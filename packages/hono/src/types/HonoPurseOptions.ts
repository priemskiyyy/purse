import type { Balance, Owner } from "@priemskiyyy/purse";
import type { Context, Env } from "hono";

/**
 * What `hono()` is given.
 *
 * @example
 * ```ts
 * const { spend, routes } = hono({
 *   purse,
 *   owner: (context: Context<Env>) => ({
 *     type: "user",
 *     id: context.get("user").id,
 *   }),
 * });
 * ```
 */
export type HonoPurseOptions<
  Type extends string,
  Balances extends { [Unit in keyof Balances]: Balance },
  TEnv extends Env,
> = {
  /** Your purse, or anything else that has balances. */
  purse: { for: (owner: Owner<Type>) => Balances };
  /** Who pays. Take it from the session, and never from what they sent. */
  owner: (
    context: Context<TEnv>,
  ) => Owner<NoInfer<Type>> | Promise<Owner<NoInfer<Type>>>;
};
