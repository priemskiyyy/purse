import type { LogEntry } from "src/types/LogEntry";
import type { Need } from "src/types/Need";
import type { Owner } from "src/types/Owner";
import type { Place } from "src/types/Place";
import type { Seen } from "src/types/Seen";
import type { Step } from "src/types/Step";
import type { Used } from "src/types/Used";
import type { Wrong } from "src/types/Wrong";

/**
 * Keeps the books. `Tx` is what `tx` takes. A store keeps rows and time and decides nothing: `testPurseStore` says whether yours is one.
 *
 * @example
 * ```ts
 * const store: Store<MemoryTransaction> = memory();
 * ```
 */
export type Store<Tx = never> = {
  /**
   * One change of one balance at a time: whoever comes second waits, and sees what the first one did. That is also so for two processes, and for a transaction that has `tx` open.
   *
   * `need` gets the time of the store after the waiting, so that all servers agree. For one balance it never goes back, even if the clock does.
   */
  change: <Answer>(
    place: Place,
    need: (now: number) => Need,
    run: (seen: Seen) => Step<Answer>,
    tx: Tx | null,
  ) => Promise<Answer>;
  /** The same without waiting for anybody, and without writing. While somebody has a transaction open, it says what was there before. */
  look: <Answer>(
    place: Place,
    need: (now: number) => Need,
    run: (seen: Seen) => Answer,
  ) => Promise<Answer>;
  /** The newest first, and only those before the entry `before`. */
  log: (
    place: Place,
    page: { limit: number; before: string | null },
  ) => Promise<LogEntry[]>;
  /**
   * What was charged in the last so many milliseconds, by day and then by kind.
   *
   * Without what cost 0, and without what was refunded later. A name can come back after `tidy`, so a refund takes back only the charge right before it.
   */
  used: (place: Place, last: number) => Promise<Used[]>;
  /** Balances whose log and grants do not say the same: the sum of every `change` in the log, and what is `left` in the grants together with the `parts` of open work. */
  audit: () => Promise<Wrong[]>;
  /**
   * Forgets closed work that nothing happened to for so many milliseconds, and empty grants that ended that long ago. The log stays.
   *
   * A grant stays while open work has units of it, and while units are left in it: the log does not say yet that they ended. Says how many pieces of work and grants it forgot together.
   */
  tidy: (older: number) => Promise<number>;
  /** Every balance of exactly this owner, with its log. */
  forget: (owner: Owner) => Promise<void>;
};
