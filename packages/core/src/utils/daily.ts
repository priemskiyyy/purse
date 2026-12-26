import type { Allowance } from "src/types/Allowance";
import type { Units } from "src/types/Units";

/**
 * So many units each day, in UTC.
 *
 * @example
 * ```ts
 * const allow = daily(3);
 * ```
 */
export const daily = (units: Units): Allowance => ({ units, every: "day" });
