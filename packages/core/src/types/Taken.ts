/**
 * What came of taking a purchase back. What is held of it does not come back later either.
 *
 * @example
 * ```ts
 * const taken: Taken = { status: "taken", units: 60, missing: 40 };
 * ```
 */
export type Taken =
  | {
      status: "taken";
      units: number;
      /** Spent, held or ended already, so they could not be taken. */
      missing: number;
    }
  | { status: "already" }
  | { status: "unknown" };
