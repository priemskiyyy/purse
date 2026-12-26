/**
 * What was used on one day for one kind of work. Work that was refunded is not in it, whenever that was.
 *
 * @example
 * ```ts
 * const used: Used = { day: "2027-01-10", kind: "draft", units: 12 };
 * ```
 */
export type Used = {
  /** In UTC. */
  day: string;
  /** What stands before the colon: `draft` of `draft:42`. */
  kind: string;
  units: number;
};
