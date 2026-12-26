/**
 * What a change has to see of the past, beside all that is still open:
 *
 * - work that is not closed
 * - the grants that the `parts` of all this work name, and of the work in `holds` too, when it is closed: a refund gives units back to them
 * - grants with units left, also when their time is over
 * - grants of a plan, whose names begin with `allow:`, until their time is over, also when they are used up
 *
 * A store may always show more than that.
 *
 * @example
 * ```ts
 * const need: Need = { grants: [], holds: ["draft:42"], cap: null };
 * ```
 */
export type Need = {
  /** Names of grants, also of those that are used up or over. */
  grants: string[];
  /** Names of holds, also of those that are closed. */
  holds: string[];
  /** Which cap to count, and since when. */
  cap: { name: string; since: number } | null;
};
