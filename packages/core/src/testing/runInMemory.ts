import type { MemoryTransaction } from "src/types/MemoryTransaction";

/** Runs this in a transaction in memory, and takes back what it did when it throws. */
export const runInMemory = async (
  run: (tx: MemoryTransaction) => Promise<void>,
) => {
  const tx: MemoryTransaction = { undo: [] };

  try {
    await run(tx);
  } catch (error) {
    for (const undo of tx.undo.toReversed()) {
      await undo();
    }

    throw error;
  }
};
