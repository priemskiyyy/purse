import { PgClient } from "@effect/sql-pg";
import type { Owner } from "@priemskiyyy/purse";
import { Purse } from "@priemskiyyy/purse";
import { testPurseStore } from "@priemskiyyy/purse/testing";
import { effect } from "@priemskiyyy/purse-effect";
import type { Context } from "effect";
import { Effect, Exit, Fiber, ManagedRuntime, Redacted } from "effect";
import { SqlClient } from "effect/sql";
import { makeStore } from "src/makeStore";
import { createDatabase } from "src/testing/createDatabase.fixture";
import { afterAll, beforeAll, expect, test } from "vitest";

const open = async () => {
  const { other, connectionString } = await createDatabase("effect");

  await other.query("create table drafts (id text primary key, text text)");

  const runtime = ManagedRuntime.make(
    PgClient.layer({
      url: Redacted.make(connectionString),
      transformResultNames: (name) => name.toUpperCase(),
      maxConnections: 20,
    }),
  );

  return { other, runtime, store: await runtime.runPromise(makeStore) };
};

const opened: Awaited<ReturnType<typeof open>>[] = [];

const app = () => {
  const [first] = opened;

  if (first === undefined) {
    throw new Error("The database is not open.");
  }

  return first;
};

beforeAll(async () => {
  opened.push(await open());
});

afterAll(async () => {
  const { other, runtime } = app();

  await runtime.dispose();
  await other.end();
});

testPurseStore<Context.Context<never>>({
  name: "Effect",
  test,
  create: async () => {
    const { other, runtime, store } = app();

    return {
      store,
      advance: async (length) => {
        await other.query("update clock.passed set length = length + $1", [
          length,
        ]);
      },
      now: async () => {
        const { rows } = await other.query<{ time: Date }>(
          "select clock_timestamp() as time",
        );

        const [row] = rows;

        if (row === undefined) {
          throw new Error("The database does not say what time it is.");
        }

        return row.time;
      },
      transaction: (run) => {
        const work = Effect.gen(function* () {
          const sql = yield* SqlClient.SqlClient;

          yield* Effect.context<never>().pipe(
            Effect.flatMap((tx) => Effect.promise(() => run(tx))),
            sql.withTransaction,
          );
        });

        return runtime.runPromise(work);
      },
    };
  },
});

const openDrafts = async (id: string) => {
  const { other, runtime, store } = app();

  const purse = new Purse({
    owners: ["user"],
    units: { credits: {} },
    store,
  });

  const { credits } = effect({
    purse,
    owner: Effect.succeed({ type: "user", id } satisfies Owner<"user">),
  });

  const saveDraft = Effect.fn("saveDraft")(function* (
    draft: string,
    text: string,
  ) {
    const sql = yield* SqlClient.SqlClient;
    const tx = yield* Effect.context<never>();

    yield* credits.ask((mine) =>
      mine.charge({ for: `draft:${draft}`, used: text.length, tx }),
    );
    yield* sql`insert into drafts (id, text) values (${draft}, ${text})`;
  });

  const finishDraft = (draft: string, text: string) =>
    SqlClient.SqlClient.pipe(
      Effect.flatMap((sql) => sql.withTransaction(saveDraft(draft, text))),
    );

  await runtime.runPromise(
    credits.ask(async (mine) => {
      await mine.give(100, { for: "gift:1", until: null });
      await mine.hold({ for: `draft:${id}`, most: 40 });
    }),
  );

  const readDrafts = async () => {
    const { rowCount } = await other.query(
      "select from drafts where id = $1 and text <> 'taken'",
      [id],
    );

    return rowCount;
  };

  const readState = () =>
    runtime.runPromise(credits.ask((mine) => mine.state()));

  return {
    other,
    runtime,
    purse,
    saveDraft,
    finishDraft,
    readDrafts,
    readState,
  };
};

test("a charge is saved together with a row of the app", async () => {
  const { runtime, finishDraft, readDrafts, readState } =
    await openDrafts("saved");

  await runtime.runPromise(finishDraft("saved", "Hello Ada"));

  expect(await readState()).toMatchObject({ left: 91, held: 0 });
  expect(await readDrafts()).toBe(1);
});

test("a charge is not saved when the row of the app is not", async () => {
  const { other, runtime, finishDraft, readDrafts, readState } =
    await openDrafts("taken");

  await other.query("insert into drafts (id, text) values ('taken', 'taken')");

  const finished = await runtime.runPromiseExit(
    finishDraft("taken", "Hello Ada"),
  );

  expect(Exit.isFailure(finished)).toBe(true);
  expect(await readState()).toMatchObject({ left: 60, held: 40 });
  expect(await readDrafts()).toBe(0);
});

test("whoever forgets the transaction hears about it", async () => {
  const { runtime, saveDraft, readDrafts, readState } =
    await openDrafts("forgotten");

  await expect(
    runtime.runPromise(saveDraft("forgotten", "Hello Ada")),
  ).rejects.toThrow("`tx` is no open transaction");

  expect(await readState()).toMatchObject({ left: 60, held: 40 });
  expect(await readDrafts()).toBe(0);
});

test("work that is interrupted leaves all or nothing", async () => {
  const { runtime, purse, finishDraft, readDrafts, readState } =
    await openDrafts("interrupted");

  const seen = new Set<string>();

  for (const wait of [0, 1, 2, 3, 4, 5, 6, 8, 10, 15]) {
    const fiber = runtime.runFork(finishDraft("interrupted", "Hello Ada"));

    await runtime.runPromise(
      Effect.sleep(wait).pipe(Effect.andThen(Fiber.interrupt(fiber))),
    );

    const { left, held } = await readState();
    const drafts = await readDrafts();

    seen.add(`${left} left, ${held} held, ${drafts} saved`);
  }

  expect(seen).toContain("60 left, 40 held, 0 saved");
  seen.delete("60 left, 40 held, 0 saved");
  seen.delete("91 left, 0 held, 1 saved");
  expect([...seen]).toEqual([]);
  expect(await purse.check()).toEqual([]);
});
