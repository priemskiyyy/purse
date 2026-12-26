import type { Closed } from "src/types/Closed";
import type { Part } from "src/types/Part";

/**
 * Units that are set aside for work, and what became of them. Times are milliseconds.
 *
 * @example
 * ```ts
 * const hold: Hold = {
 *   for: "draft:42",
 *   most: 50,
 *   turn: 1,
 *   at: 0,
 *   due: 600_000,
 *   touched: 0,
 *   cap: null,
 *   parts: [{ grant: "purchase:1", units: 50 }],
 *   closed: null,
 * };
 * ```
 */
export type Hold = {
  for: string;
  most: number;
  /** How often work was held under this name. A server that was too slow has an older turn than the one that has the work now. */
  turn: number;
  /** When it was held. A cap counts it in the period of this moment. */
  at: number;
  /** When its server counts as dead. */
  due: number;
  /** When something last happened to it. `tidy` goes by this. */
  touched: number;
  cap: string | null;
  /** Where the units came from, and after a charge only those that were used. */
  parts: Part[];
  closed: Closed | null;
};
