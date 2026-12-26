import { Purse } from "@priemskiyyy/purse";
import { Client, Pool } from "pg";
import { createDatabase } from "src/testing/createDatabase.fixture";
import { runInPool } from "src/testing/runInPool.fixture";
import { pg } from "src/utils/pg";
import { schema } from "src/utils/schema";
import { afterAll, beforeEach, expect, onTestFinished, test } from "vitest";

const connectionString = await createDatabase("store");
const pool = new Pool({ connectionString, max: 10 });

const purse = new Purse({
  owners: ["user"],
  units: { credits: {} },
  store: pg({ pool }),
});

const { credits } = purse.for({ type: "user", id: "ada" });

beforeEach(async () => {
  await purse.forget({ type: "user", id: "ada" });
  await credits.give(10, { for: "gift:a", until: null });
});

afterAll(() => pool.end());

test("a client that has begun no transaction is refused, because it would hold no lock", async () => {
  const client = await pool.connect();

  // Also when it fails, because the pool waits at its end for whoever has a client.
  onTestFinished(() => client.release());

  await expect(
    credits.charge({ for: "run:1", used: 1, tx: client }),
  ).rejects.toThrow("Purse: `tx` is no open transaction");

  await runInPool(pool, async (tx) => {
    await credits.hold({ for: "run:1", most: 1, tx });
  });

  expect(await credits.left()).toBe(9);
});

test("a server that begins every transaction in a stricter way changes nothing", async () => {
  const strict = new Pool({
    connectionString: await createDatabase("store_strict"),
    max: 10,
  });

  // It counts for connections that are made later.
  await pool.query(
    "alter database purse_test_store_strict set default_transaction_isolation = serializable",
  );

  const { credits: same } = new Purse({
    owners: ["user"],
    units: { credits: {} },
    store: pg({ pool: strict }),
  }).for({ type: "user", id: "ada" });

  await same.give(10, { for: "gift:a", until: null });

  const answers = await Promise.all(
    Array.from({ length: 10 }, async (_, one) => {
      const { status } = await same.hold({ for: `run:${one}`, most: 3 });

      return status;
    }),
  );

  await strict.end();

  expect(answers.filter((status) => status === "held")).toHaveLength(3);
  expect(answers.filter((status) => status === "short")).toHaveLength(7);
});

test("the database refuses what would make the books wrong, whoever writes it", async () => {
  await expect(
    pool.query('update purse_grants set "left" = -1'),
  ).rejects.toThrow("violates check constraint");
  await expect(
    pool.query('update purse_grants set "left" = 11'),
  ).rejects.toThrow("violates check constraint");
  await expect(
    pool.query("update purse_grants set is_taken = true"),
  ).rejects.toThrow("violates check constraint");

  expect(await purse.check()).toEqual([]);
});

test("what somebody changed by hand is found", async () => {
  await pool.query('update purse_grants set "left" = 9');

  expect(await purse.check()).toEqual([
    { owner: { type: "user", id: "ada" }, unit: "credits", log: 10, there: 9 },
  ]);
});

test("the schema may be run again, and keeps what is there", async () => {
  await pool.query(schema);

  expect(await credits.left()).toBe(10);
});

test("a line of a newer version is not read as something else", async () => {
  await pool.query("update purse_log set kind = 'swap'");

  await expect(credits.log()).rejects.toThrow('a line of the kind "swap"');
});

test("whoever waits for a balance gets the time after the waiting", async () => {
  const client = new Client({ connectionString });

  await client.connect();
  onTestFinished(() => client.end());
  await client.query("begin");
  await credits.hold({ for: "run:slow", most: 1 });
  await client.query("select from purse_accounts for update");

  const start = Date.now();
  const waiting = credits.hold({ for: "run:1", most: 1, within: "1h" });

  await client.query("select pg_sleep(0.3)");
  await client.query("commit");

  const answer = await waiting;

  expect(answer).toMatchObject({ status: "held" });

  const { holds } = await credits.state();
  const mine = holds.find(({ for: name }) => name === "run:1");

  expect(mine?.until.getTime()).toBeGreaterThan(start + 3_600_000 + 250);
});
