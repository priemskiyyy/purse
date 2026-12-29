import type { Every } from "src/types/Every";
import type { Units } from "src/types/Units";

/**
 * What a plan gives: so many units in each period, or so many until an end. `since` moves the beginning of the period, for a plan that was bought on the 12th.
 *
 * @example
 * ```ts
 * const allowance: Allowance = { units: 20, every: "month" };
 * ```
 */
export type Allowance =
  | { units: Units; every: Every; since?: Date | number; until?: never }
  | { units: Units; until: Date | number; every?: never; since?: never };
