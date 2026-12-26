import type { Cap, Duration, Name } from "@priemskiyyy/purse";
import type { Context, Env } from "hono";

/**
 * What a route costs, and by which name the same request is known again.
 *
 * @example
 * ```ts
 * const price: Price<Env> = {
 *   cost: 1,
 *   for: (context) => `export:${context.req.param("id")}`,
 * };
 * ```
 */
export type Price<TEnv extends Env> = {
  /** Known before the route runs. It may depend on what was asked for. */
  cost: number | ((context: Context<TEnv>) => number | Promise<number>);
  /** The same for a request that is sent again, and another one for every other. */
  for: (context: Context<TEnv>) => Name | Promise<Name>;
  /** How long the route may take, and `"10m"` without it. */
  within?: Duration;
  /** For a member of a team. */
  cap?: (context: Context<TEnv>) => Cap | Promise<Cap>;
};
