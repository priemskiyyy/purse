/**
 * What a charge noticed: it got to `low`, or nothing is there any more. Said once, by the charge that got there.
 *
 * @example
 * ```ts
 * if (draft.warning === "low") {
 *   await mail.sendRunningLow(user);
 * }
 * ```
 */
export type Warning = "low" | "empty" | null;
