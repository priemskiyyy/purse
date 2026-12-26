import type { StoreHarness } from "src/types/StoreHarness";

/**
 * How `testPurseStore` is run. `test` is the one of your test runner, so Purse imports none.
 *
 * @example
 * ```ts
 * const suite: StoreSuite<MemoryTransaction> = { name: "memory", test, create };
 * ```
 */
export type StoreSuite<Tx> = {
  /** Stands before the name of each law. */
  name: string;
  test: (name: string, run: () => Promise<void>) => void;
  /** Makes an empty store, or opens one again: each law uses owners of its own. */
  create: () => Promise<StoreHarness<Tx>>;
};
