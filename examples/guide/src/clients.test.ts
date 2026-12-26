import { Purse } from "@priemskiyyy/purse";
import { kysely } from "@priemskiyyy/purse-postgres/kysely";
import { Kysely, PostgresDialect } from "kysely";
import { Pool } from "pg";
import { createDatabase } from "src/testing/createDatabase.fixture";
import { expect, onTestFinished, test } from "vitest";

test("an app with Kysely goes on when all its connections break", async () => {
  const { other, connectionString } = await createDatabase("kysely");

  onTestFinished(() => other.end());

  const pool = new Pool({ connectionString });
  const broken = Promise.withResolvers<Error>();
  const report = broken.resolve;

  pool.on("error", report);
  pool.on("connect", (client) => client.on("error", report));

  const db = new Kysely<object>({ dialect: new PostgresDialect({ pool }) });

  onTestFinished(() => db.destroy());

  const purse = new Purse({
    owners: ["user"],
    units: { credits: {} },
    store: kysely({ db }),
  });

  const { credits } = purse.for({ type: "user", id: "ada" });

  await credits.give(5, { for: "gift:1", until: null });

  await other.query(
    "select pg_terminate_backend(pid) from pg_stat_activity where datname = current_database() and pid <> pg_backend_pid()",
  );

  expect((await broken.promise).message).toContain("terminating connection");
  expect(await credits.left()).toBe(5);
});
