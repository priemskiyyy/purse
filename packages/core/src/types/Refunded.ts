/**
 * What came of a refund.
 *
 * @example
 * ```ts
 * const refunded: Refunded = { status: "refunded", units: 12, ended: 0 };
 * ```
 */
export type Refunded =
  | {
      status: "refunded";
      units: number;
      /** Their grant ended or was taken in the meantime, so they did not come back. */
      ended: number;
    }
  | { status: "already" }
  | { status: "unknown" };
