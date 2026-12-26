import { setTimeout as sleep } from "node:timers/promises";
import { Purse } from "@priemskiyyy/purse";
import type { Duration, Name } from "@priemskiyyy/purse";
import { pg } from "@priemskiyyy/purse-postgres/pg";
import { Pool } from "pg";

// One server of an app, a process of its own. It runs what is built, as an app would, and does what is left of the work until there is nothing left to do.

const {
  DATABASE_URL: connectionString,
  PIECES = "0",
  SECONDS = "0",
} = process.env;

const pool = new Pool({ connectionString, max: 10 });
const within: Duration = `${Number.parseInt(SECONDS, 10)}s`;

const purse = new Purse({
  owners: ["user"],
  units: { credits: {} },
  store: pg({ pool }),
});

const { credits } = purse.for({ type: "user", id: "ada" });

/** Says whether there is nothing more to do for this one. */
const work = async (name: Name) => {
  const { status } = await credits.spend(
    { for: name, cost: 3, within },
    async () => {
      await sleep(Math.random() * 20);
      await pool.query("insert into written (text) values ($1)", [name]);
    },
  );

  return status !== "running";
};

const names = Array.from(
  { length: Number.parseInt(PIECES, 10) },
  (_, piece): Name => `draft:${piece}`,
).toSorted(() => Math.random() - 0.5);

const doAll = async (list: Name[]): Promise<void> => {
  const left: Name[] = [];

  await Promise.all(
    Array.from({ length: 10 }, async (_, hand) => {
      for (const [index, name] of list.entries()) {
        if (index % 10 === hand && !(await work(name))) {
          left.push(name);
        }
      }
    }),
  );

  if (left.length > 0) {
    await sleep(50);
    await doAll(left);
  }
};

await doAll(names);
await pool.end();
