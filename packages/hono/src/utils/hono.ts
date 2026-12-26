import type { Balance, Owner } from "@priemskiyyy/purse";
import type { Context, Env } from "hono";
import type { HonoPurse } from "src/types/HonoPurse";
import type { HonoPurseOptions } from "src/types/HonoPurseOptions";
import type { LoosePurse } from "src/types/internal/LoosePurse";
import { createRoutes } from "src/utils/internal/createRoutes";
import { createSpend } from "src/utils/internal/createSpend";
import { refuse } from "src/utils/internal/refuse";

/**
 * Credits in Hono: a price in front of a route, and what the screen shows.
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
 *
 * app
 *   .route("/purse", routes)
 *   .post(
 *     "/exports/:id",
 *     spend("exports", {
 *       cost: 1,
 *       for: (context) => `export:${context.req.param("id")}`,
 *     }),
 *     makeExport,
 *   );
 * ```
 */
export function hono<
  Type extends string,
  Balances extends { [Unit in keyof Balances]: Balance },
  TEnv extends Env,
>(
  options: HonoPurseOptions<Type, Balances, TEnv>,
): HonoPurse<keyof Balances & string, TEnv>;

export function hono<TEnv extends Env>(options: {
  purse: LoosePurse;
  owner: (context: Context<TEnv>) => Owner | Promise<Owner>;
}): object {
  return {
    spend: createSpend(options),
    refuse,
    routes: createRoutes(options),
  };
}
