import type { Allowance } from "src/types/Allowance";
import type { Units } from "src/types/Units";

/**
 * So many units each month, in UTC. With `since`, a month begins on the day and at the time that a plan was bought. What is left at its end is gone.
 *
 * @example
 * ```ts
 * const allow = monthly(1000, { since: subscription.startedAt });
 * ```
 */
export const monthly = (
  units: Units,
  { since }: { since?: Date | number } = {},
): Allowance => {
  if (since === undefined) {
    return { units, every: "month" };
  }

  return { units, every: "month", since };
};
