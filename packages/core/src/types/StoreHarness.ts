import type { Store } from "src/types/Store";

/**
 * A store and what `testPurseStore` has to do around it.
 *
 * @example
 * ```ts
 * const harness: StoreHarness<MemoryTransaction> = {
 *   store: memory({ now: () => clock.time }),
 *   advance: async (length) => {
 *     clock.time += length;
 *   },
 *   now: async () => new Date(clock.time),
 *   transaction,
 * };
 * ```
 */
export type StoreHarness<Tx> = {
  store: Store<Tx>;
  /** Moves the clock of the store by so many milliseconds. */
  advance: (length: number) => Promise<void>;
  /** By the clock of the store. */
  now: () => Promise<Date>;
  /** Runs this in a transaction, and rolls it back when it throws. `null` for a store that takes no `tx`: then the laws about transactions say nothing. */
  transaction: ((run: (tx: Tx) => Promise<void>) => Promise<void>) | null;
};
