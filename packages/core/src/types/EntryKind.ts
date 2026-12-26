/**
 * What can happen to a balance.
 *
 * - `give`, `raise`: units came, or a better plan added some.
 * - `take`: a purchase was paid back.
 * - `hold`, `charge`, `release`: work began, was paid, or was let go.
 * - `late`: work was not heard of within its time, and was let go.
 * - `end`: units ended unused.
 * - `refund`: paid work was no good, and its units came back.
 *
 * @example
 * ```ts
 * const kind: EntryKind = "charge";
 * ```
 */
export type EntryKind =
  | "give"
  | "raise"
  | "take"
  | "hold"
  | "charge"
  | "release"
  | "late"
  | "end"
  | "refund";
