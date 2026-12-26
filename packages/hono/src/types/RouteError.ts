/**
 * What the routes of `hono()` say when they cannot answer. Whoever builds the screen made the mistake, and not the customer.
 *
 * @example
 * ```ts
 * const error: RouteError = { code: "UNKNOWN_UNIT", unit: "credit" };
 * ```
 */
export type RouteError =
  | { code: "UNKNOWN_UNIT"; unit: string }
  | { code: "INVALID_INPUT"; message: string };
