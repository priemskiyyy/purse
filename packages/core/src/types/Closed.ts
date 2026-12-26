/**
 * How work ended. `late` means that nobody said so within its time. Its units went back, and it may still be charged.
 *
 * @example
 * ```ts
 * const closed: Closed = { how: "charged", used: 12, lost: 0 };
 * ```
 */
export type Closed =
  | { how: "charged"; used: number; lost: number }
  | { how: "refunded"; used: number }
  | { how: "released" }
  /** `isUnlimited` when it was held without a limit, so a late charge takes no units either. */
  | { how: "late"; isUnlimited: boolean };
