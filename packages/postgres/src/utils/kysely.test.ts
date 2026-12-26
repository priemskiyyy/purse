import {
  CamelCasePlugin,
  CompiledQuery,
  Kysely,
  ParseJSONResultsPlugin,
  PostgresDialect,
} from "kysely";
import { Pool } from "pg";
import { createDatabase } from "src/testing/createDatabase.fixture";
import { testDriver } from "src/testing/testDriver.fixture";
import { kysely } from "src/utils/kysely";
import { afterAll, beforeAll, test } from "vitest";

testDriver({
  name: "Kysely",
  runner: { test, beforeAll, afterAll },
  connect: async () => {
    const connectionString = await createDatabase("kysely");

    const db = new Kysely<object>({
      dialect: new PostgresDialect({
        pool: new Pool({ connectionString, max: 20 }),
      }),
      // An app may have them, and they are not for the questions of Purse.
      plugins: [new ParseJSONResultsPlugin(), new CamelCasePlugin()],
    });

    return {
      store: kysely({ db }),
      ask: async (text) =>
        (await db.executeQuery<object>(CompiledQuery.raw(text))).rows,
      transaction: (run) => db.transaction().execute(run),
      close: () => db.destroy(),
    };
  },
});
