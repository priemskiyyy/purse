import { testPurseStore } from "@priemskiyyy/purse/testing";
import { openStore } from "src/openStore";
import { test } from "vitest";

testPurseStore({
  name: "mine",
  test,
  create: async () => {
    const { store, clock } = await openStore();

    return {
      store,
      advance: async (length) => {
        clock.time += length;
      },
      now: async () => new Date(clock.time),
      // Or a function that runs something in a transaction of your database.
      transaction: null,
    };
  },
});
