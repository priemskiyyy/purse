/**
 * Units that were given: bought, a present, or what a plan gives. Times are milliseconds.
 *
 * @example
 * ```ts
 * const grant: Grant = {
 *   for: "purchase:1",
 *   units: 1000,
 *   left: 988,
 *   until: null,
 *   order: 1,
 *   isTaken: false,
 * };
 * ```
 */
export type Grant = {
  for: string;
  units: number;
  left: number;
  until: number | null;
  /** Of two that end together, the older one is spent first. */
  order: number;
  isTaken: boolean;
};
