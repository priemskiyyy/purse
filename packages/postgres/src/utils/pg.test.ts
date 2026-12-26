import { Pool, types } from "pg";
import type { PoolClient } from "pg";
import { createDatabase } from "src/testing/createDatabase.fixture";
import { runInPool } from "src/testing/runInPool.fixture";
import { testDriver } from "src/testing/testDriver.fixture";
import { pg } from "src/utils/pg";
import { afterAll, beforeAll, expect, test } from "vitest";

const TEXT: number = types.builtins.TEXT;

/** Some clients cannot read every type, so Purse asks only for texts. This one refuses all others. */
const strict = {
  getTypeParser: (type: number) => {
    if (type === TEXT) {
      return (text: string) => text;
    }

    return () => {
      throw new Error(`Nobody promised to read the type ${type}.`);
    };
  },
};

testDriver<PoolClient>({
  name: "pg",
  runner: { test, beforeAll, afterAll },
  connect: async () => {
    const connectionString = await createDatabase("pg");
    const pool = new Pool({ connectionString, max: 20, types: strict });

    return {
      store: pg({ pool }),
      ask: async (text) => (await pool.query<object>(text)).rows,
      transaction: (run) => runInPool(pool, run),
      close: () => pool.end(),
    };
  },
});

test("a connection is listened to once, however many stores there are", async () => {
  const connectionString = await createDatabase("pg_listeners");
  const pool = new Pool({ connectionString, max: 1 });
  const counts: number[] = [];

  for (let stores = 0; stores < 3; stores += 1) {
    await pg({ pool }).tidy(1);
    await pg({ pool }).change(
      { owner: { type: "user", id: "ada" }, unit: "credits" },
      () => ({ grants: [], holds: [], cap: null }),
      ({ account }) => ({ account, entries: [], answer: null }),
      null,
    );

    const client = await pool.connect();

    counts.push(client.listenerCount("error"), pool.listenerCount("error"));
    client.release();
  }

  await pool.end();

  expect(counts).toEqual([1, 1, 1, 1, 1, 1]);
});

test("a connection that the app takes itself is listened to, too", async () => {
  const connectionString = await createDatabase("pg_taken");
  const pool = new Pool({ connectionString, max: 1 });

  pg({ pool });

  const client = await pool.connect();

  expect(client.listenerCount("error")).toBe(1);

  client.release();
  await pool.end();
});

test("whoever gets a connection next is not inside of a transaction that failed", async () => {
  const connectionString = await createDatabase("pg_failed");
  const pool = new Pool({ connectionString, max: 1 });

  const failed = pg({ pool }).change(
    { owner: { type: "user", id: "ada" }, unit: "credits" },
    () => ({ grants: [], holds: [], cap: null }),
    () => {
      throw new Error("no");
    },
    null,
  );

  await expect(failed).rejects.toThrow("no");

  const { rows } = await pool.query<object>(
    "select txid_current_if_assigned()::text as open, (select count(*)::int from purse_accounts) as accounts",
  );

  await pool.end();

  expect(rows).toEqual([{ open: null, accounts: 0 }]);
});
