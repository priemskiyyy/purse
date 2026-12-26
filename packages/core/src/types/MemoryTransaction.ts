/**
 * A transaction in memory. What is in `undo` runs backwards when it fails. It is the same as Relay's, so work that ends with `finish` can be tested without a database.
 *
 * @example
 * ```ts
 * const tx: MemoryTransaction = { undo: [] };
 *
 * await credits.charge({ for: "run:1", used: 12, tx });
 * ```
 */
export type MemoryTransaction = { undo: (() => unknown)[] };
