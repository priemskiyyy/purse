import postgresjs from "postgres";
import { createDatabase } from "src/testing/createDatabase.fixture";
import { testDriver } from "src/testing/testDriver.fixture";
import { postgres } from "src/utils/postgres";
import { afterAll, beforeAll, test } from "vitest";

testDriver({
  name: "postgres.js",
  runner: { test, beforeAll, afterAll },
  connect: async () => {
    const sql = postgresjs(await createDatabase("postgresjs"), { max: 20 });

    return {
      store: postgres({ sql }),
      ask: async (text) => Array.from<object>(await sql.unsafe(text)),
      transaction: (run) => sql.begin(run),
      close: () => sql.end(),
    };
  },
});
