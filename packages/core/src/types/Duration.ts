/**
 * How long, as a number and a unit. The same as in Relay.
 *
 * @example
 * ```ts
 * const within: Duration = "10m";
 * ```
 */
export type Duration = `${number}${"ms" | "s" | "m" | "h" | "d"}`;
