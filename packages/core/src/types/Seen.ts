import type { Account } from "src/types/Account";

/**
 * What a store found.
 *
 * @example
 * ```ts
 * const seen: Seen = { account, now: 1_800_000_000_000, capped: 0 };
 * ```
 */
export type Seen = {
  account: Account;
  /** By the clock of the store, in milliseconds. */
  now: number;
  /** What was used and is held under the cap since `need.cap.since`. A hold past its time counts no more. */
  capped: number;
};
