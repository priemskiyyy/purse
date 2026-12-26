import type { Env } from "hono";
import type { HonoRefuse } from "src/types/HonoRefuse";
import type { HonoRoutes } from "src/types/HonoRoutes";
import type { HonoSpend } from "src/types/HonoSpend";

/**
 * What `hono()` gives you.
 *
 * @example
 * ```ts
 * const { spend, refuse, routes }: HonoPurse<"credits" | "exports", Env> =
 *   hono(options);
 * ```
 */
export type HonoPurse<Unit extends string, TEnv extends Env> = {
  /** In front of a route that has a price. */
  spend: HonoSpend<Unit, TEnv>;
  /** The same answers for a route that spends by itself. */
  refuse: HonoRefuse<Unit>;
  /** `GET /` says what is left of everything, `GET /credits/log` what happened, and `GET /credits/used?last=30d` is for a chart. All of them are about whoever asks. */
  routes: HonoRoutes<Unit, TEnv>;
};
