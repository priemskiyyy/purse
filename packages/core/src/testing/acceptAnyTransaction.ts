import type { MemoryTransaction } from "src/types/MemoryTransaction";
import type { Store } from "src/types/Store";

const isInMemory = (tx: unknown): tx is MemoryTransaction =>
  typeof tx === "object" &&
  tx !== null &&
  "undo" in tx &&
  Array.isArray(tx.undo);

/** The code under test hands over the transaction of its own database. The books are in memory here, so they can only join one that is in memory too, such as Relay's. */
export const acceptAnyTransaction = (
  store: Store<MemoryTransaction>,
): Store<unknown> => ({
  ...store,
  change: (place, need, run, tx) =>
    store.change(place, need, run, isInMemory(tx) ? tx : null),
});
