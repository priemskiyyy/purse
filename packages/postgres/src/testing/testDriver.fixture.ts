import { testPurseStore } from "@priemskiyyy/purse/testing";
import { createHarness } from "src/testing/createHarness.fixture";
import type { TestClient } from "src/testing/TestClient.fixture";

/** What Vitest and Bun have in common. */
type Runner = {
  test: (name: string, run: () => Promise<void>) => unknown;
  beforeAll: (run: () => Promise<void>) => unknown;
  afterAll: (run: () => Promise<void>) => unknown;
};

/** Runs every law of a store over this client. */
export const testDriver = <Transaction>({
  name,
  runner: { test, beforeAll, afterAll },
  connect,
}: {
  name: string;
  runner: Runner;
  connect: () => Promise<TestClient<Transaction>>;
}) => {
  const opened: TestClient<Transaction>[] = [];

  beforeAll(async () => {
    opened.push(await connect());
  });

  afterAll(async () => {
    await Promise.all(opened.map(async (client) => client.close()));
  });

  testPurseStore({
    name,
    test,
    create: async () => {
      const [client] = opened;

      if (client === undefined) {
        throw new Error("The client is not open");
      }

      return createHarness(client);
    },
  });
};
