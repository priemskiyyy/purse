import { setTimeout as sleep } from "node:timers/promises";
import type { Name, Store } from "@priemskiyyy/purse";
import { Purse } from "@priemskiyyy/purse";
import { postgres } from "@priemskiyyy/purse-postgres";
import { pg } from "@priemskiyyy/purse-postgres/pg";
import { Client, Pool } from "pg";
import postgresjs from "postgres";
import { createDatabase } from "src/testing/createDatabase.fixture";
import { expect, test } from "vitest";

const HANDS = 6;
const PIECES = 40;
const START = 10_000;
// On a slow machine a request takes longer than the next one of these takes to come, and then nobody would ever be done.
const MOST_KILLS = 300;

type Opened = { store: Store; close: () => Promise<unknown> };

/** Closes connections in the middle of a question or between two, as a failover or a bad network does. */
const startKiller = async (url: string) => {
  const client = new Client({ connectionString: url });
  const state = { isOver: false, kills: 0 };

  await client.connect();

  const kill = async () => {
    while (!state.isOver && state.kills < MOST_KILLS) {
      const { rowCount } = await client.query(
        `select pg_terminate_backend(pid) from pg_stat_activity
        where datname = current_database() and pid <> pg_backend_pid() and state <> 'idle'
        order by random() limit 1`,
      );

      state.kills += rowCount ?? 0;
      await sleep(8);
    }

    await client.end();
  };

  const killing = kill();

  return {
    stop: async () => {
      state.isOver = true;
      await killing;

      return state.kills;
    },
  };
};

const clients: {
  [name: string]: (url: string) => Opened;
} = {
  "postgres.js": (url) => {
    const sql = postgresjs(url, { max: HANDS, onnotice: () => {} });

    return { store: postgres({ sql }), close: () => sql.end() };
  },
  pg: (connectionString) => {
    const pool = new Pool({ connectionString, max: HANDS });

    return { store: pg({ pool }), close: () => pool.end() };
  },
};

test.for(Object.entries(clients))(
  "%s: whatever connection dies, a customer pays once",
  { timeout: 120_000 },
  async ([name, open], { annotate }) => {
    const url = await createDatabase(`killed_${name.replace(".", "")}`);
    const { store, close } = open(url);

    const purse = new Purse({
      owners: ["user"],
      units: { credits: {} },
      store,
    });

    const { credits } = purse.for({ type: "user", id: "ada" });

    await credits.give(START, { for: "gift:a", until: null });

    const killer = await startKiller(url);
    const failures: unknown[] = [];

    /** What an app does whose request failed: the same once more. */
    const insist = async (work: Name): Promise<void> => {
      try {
        await credits.hold({ for: work, most: 5 });

        const { status } = await credits.charge({ for: work, used: 3 });

        if (status === "charged") {
          return;
        }
      } catch (error) {
        failures.push(error);
        await sleep(2);
      }

      await insist(work);
    };

    await Promise.all(
      Array.from({ length: HANDS }, async (_, hand) => {
        for (let piece = 0; piece < PIECES; piece += 1) {
          await insist(`run:${hand}-${piece}`);
        }
      }),
    );

    const kills = await killer.stop();

    await annotate(JSON.stringify({ kills, failures: failures.length }));

    const { left, held } = await credits.state();

    expect(kills).toBeGreaterThan(20);
    expect(failures.length).toBeGreaterThan(0);
    expect({ left, held }).toEqual({
      left: START - 3 * HANDS * PIECES,
      held: 0,
    });
    expect(await purse.check()).toEqual([]);

    await close();
  },
);

test("a connection of pg that breaks while nobody uses it does not end the process", async () => {
  const connectionString = await createDatabase("killed_idle");
  const pool = new Pool({ connectionString });
  const other = new Pool({ connectionString, max: 1 });
  const store = pg({ pool });
  const broken = Promise.withResolvers<Error>();

  pool.on("error", broken.resolve);
  await store.tidy(1);
  await other.query(
    "select pg_terminate_backend(pid) from pg_stat_activity where datname = current_database() and pid <> pg_backend_pid()",
  );

  // Mine, and the one of Purse, without which an app would have to have it.
  expect(pool.listenerCount("error")).toBe(2);
  expect((await broken.promise).message).toContain("terminating connection");
  expect(await store.tidy(1)).toBe(0);

  await pool.end();
  await other.end();
});
