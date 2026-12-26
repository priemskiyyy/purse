import { PGlite } from "@electric-sql/pglite";
import { CLOCK } from "src/testing/clock.fixture";
import { testDriver } from "src/testing/testDriver.fixture";
import { pglite } from "src/utils/pglite";
import { schema } from "src/utils/schema";
import { afterAll, beforeAll, test } from "vitest";

testDriver({
  name: "PGlite",
  runner: { test, beforeAll, afterAll },
  connect: async () => {
    const db = new PGlite();

    await db.exec(CLOCK);
    await db.exec("set search_path = clock, public, pg_catalog");
    await db.exec(schema);

    return {
      store: pglite({ db }),
      ask: async (text) => (await db.query<object>(text)).rows,
      transaction: (run) => db.transaction(run),
      close: () => db.close(),
    };
  },
});
