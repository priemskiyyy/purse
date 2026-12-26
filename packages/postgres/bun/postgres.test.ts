import { SQL } from "bun";
import { afterAll, beforeAll, test } from "bun:test";
import { createDatabase } from "src/testing/createDatabase.fixture";
import { testDriver } from "src/testing/testDriver.fixture";
import { postgres } from "src/utils/postgres";

testDriver({
  name: "Bun",
  runner: { test, beforeAll, afterAll },
  connect: async () => {
    const sql = new SQL(await createDatabase("bun"), { max: 20 });

    return {
      store: postgres({ sql }),
      ask: async (text) => Array.from<object>(await sql.unsafe(text)),
      transaction: (run) => sql.begin(run),
      close: () => sql.close(),
    };
  },
});
