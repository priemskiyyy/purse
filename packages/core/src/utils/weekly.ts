import type { Allowance } from "src/types/Allowance";
import type { Units } from "src/types/Units";

/**
 * So many units each week. A week begins on Monday, in UTC.
 *
 * @example
 * ```ts
 * const allow = weekly(5);
 * ```
 */
export const weekly = (units: Units): Allowance => ({ units, every: "week" });
