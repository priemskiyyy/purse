import { sql } from "drizzle-orm";
import { drizzle as drizzleOrm } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { createDatabase } from "src/testing/createDatabase.fixture";
import { testDriver } from "src/testing/testDriver.fixture";
import { drizzle } from "src/utils/drizzle";
import { afterAll, beforeAll, test } from "vitest";

testDriver({
  name: "Drizzle",
  runner: { test, beforeAll, afterAll },
  connect: async () => {
    const connectionString = await createDatabase("drizzle");
    const client = new Pool({ connectionString, max: 20 });
    const db = drizzleOrm({ client });

    return {
      store: drizzle({ db }),
      ask: async (text) => {
        // Drizzle 1 may give a list of answers.
        const answers = [await db.execute(sql.raw(text))].flat();

        return answers.flatMap(({ rows }) => rows);
      },
      transaction: (run) => db.transaction(run),
      close: () => client.end(),
    };
  },
});
