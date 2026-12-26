import type { StoreHarness } from "@priemskiyyy/purse/testing";
import type { TestClient } from "src/testing/TestClient.fixture";

const readTime = (row: object | undefined) => {
  if (row === undefined || !("time" in row) || typeof row.time !== "string") {
    throw new Error("The database does not say what time it is.");
  }

  return new Date(Number.parseInt(row.time, 10));
};

/** The laws share a database, and each of them has an owner of its own. The clock only goes on, so nobody disturbs the others. */
export const createHarness = <Transaction>({
  store,
  ask,
  transaction,
}: TestClient<Transaction>): StoreHarness<Transaction> => ({
  store,
  advance: async (length) => {
    await ask(`update clock.passed set length = length + ${length}`);
  },
  now: async () => {
    const [row] = await ask(
      "select floor(extract(epoch from clock_timestamp()) * 1000)::text as time",
    );

    return readTime(row);
  },
  transaction: async (run) => {
    await transaction(run);
  },
});
