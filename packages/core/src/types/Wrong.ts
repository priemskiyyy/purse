import type { Place } from "src/types/Place";

/**
 * A balance whose log and grants do not say the same, so something wrote behind the back of Purse.
 *
 * @example
 * ```ts
 * const wrong: Wrong[] = await purse.check();
 * ```
 */
export type Wrong = Place & {
  /** What is there according to the log. */
  log: number;
  /** What the grants and the holds say. */
  there: number;
};
