/**
 * Why Purse threw.
 *
 * - `INVALID_CONFIGURATION`: an owner, a unit or an allowance cannot work as it is written.
 * - `INVALID_NAME`: a name says nothing, such as `draft:undefined`, or no database would take it. Nothing happened.
 * - `INVALID_INPUT`: anything else that a call was given means nothing, such as half a credit, an owner without an id, or a `tx` that is over. Nothing happened either.
 *
 * @example
 * ```ts
 * const code: PurseErrorCode = "INVALID_INPUT";
 * ```
 */
export type PurseErrorCode =
  "INVALID_CONFIGURATION" | "INVALID_NAME" | "INVALID_INPUT";
