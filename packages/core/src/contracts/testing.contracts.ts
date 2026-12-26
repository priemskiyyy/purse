import { attack } from "src/testing/attack";
import { createTestPurse } from "src/testing/createTestPurse";
import { stress } from "src/testing/stress";
import { testPurseStore } from "src/testing/testPurseStore";
import type { Balance } from "src/types/Balance";
import type { Finding } from "src/types/Finding";
import type { Store } from "src/types/Store";
import type { StressReport } from "src/types/StressReport";
import { monthly } from "src/utils/monthly";
import { Purse } from "src/utils/Purse";
import { test } from "vitest";

type Transaction = { query: (text: string) => Promise<void> };

type Begin = <Answer>(
  run: (tx: Transaction) => Promise<Answer>,
) => Promise<Answer>;

/** Your code is written for the transaction of your database, and its tests have none. */
export const verifyTesting = async (
  store: Store<Transaction>,
  begin: Begin,
) => {
  const writeDraft = async (options: {
    credits: Balance<Transaction>;
    request: string;
    model: () => Promise<number>;
  }) => options;

  (await attack(({ credits, request, work }) =>
    writeDraft({ credits, request, model: work }),
  )) satisfies Finding[];

  const purse = new Purse({
    owners: ["user", "team"],
    units: {
      credits: { allow: ({ type }) => monthly({ user: 1, team: 2 }[type]) },
    },
    store,
  });

  const { customer, advance } = createTestPurse(purse);

  await writeDraft({
    credits: customer("ada", "team").credits,
    request: "1",
    model: async () => 1,
  });
  advance("31d");

  (await stress(
    ({ credits, request, work }) =>
      writeDraft({ credits, request, model: work }),
    { purse, owner: "team", unit: "credits" },
  )) satisfies StressReport;

  const nothing = async () => undefined;

  // @ts-expect-error there is no such owner
  await stress(nothing, { purse, owner: "org", unit: "credits" });

  // @ts-expect-error there is no such unit
  await stress(nothing, { purse, owner: "user", unit: "credit" });

  // @ts-expect-error it has to be said who pays
  await stress(nothing, { purse, unit: "credits" });

  testPurseStore({
    name: "mine",
    test,
    create: async () => ({
      store,
      advance: async () => undefined,
      now: async () => new Date(),
      transaction: async (run) => run({ query: async () => undefined }),
    }),
  });

  // Many clients answer what `run` answers. Then TypeScript has to hear what a transaction is.
  testPurseStore<Transaction>({
    name: "mine",
    test,
    create: async () => ({
      store,
      advance: async () => undefined,
      now: async () => new Date(),
      transaction: begin,
    }),
  });

  // @ts-expect-error there is no such owner
  customer("ada", "org");

  // @ts-expect-error there is no such unit
  await customer("ada").credit.left();

  testPurseStore<Transaction>({
    name: "mine",
    test,
    // @ts-expect-error it does not say whether it can be part of a transaction
    create: async () => ({
      store,
      advance: async () => undefined,
      now: async () => new Date(),
    }),
  });
};
