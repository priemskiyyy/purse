/**
 * What came of letting go. Work that was paid stays paid.
 *
 * @example
 * ```ts
 * const released: Released = { status: "released" };
 * ```
 */
export type Released =
  | { status: "released" }
  | { status: "charged"; used: number }
  | { status: "unknown" };
