import type { LogEntry, State, Used } from "@priemskiyyy/purse";
import type { Env, Hono } from "hono";
import type { Reading } from "src/types/internal/Reading";
import type { Written } from "src/types/internal/Written";

/**
 * What a screen can ask. The client of Hono knows all of it: `client.purse[":unit"].log.$get(…)`.
 *
 * @example
 * ```ts
 * const routes: HonoRoutes<"credits" | "exports", Env> = hono(options).routes;
 * ```
 */
export type HonoRoutes<Unit extends string, TEnv extends Env> = Hono<
  TEnv,
  {
    "/": {
      $get: {
        input: object;
        output: Written<{ [Name in Unit]: State }>;
        outputFormat: "json";
        status: 200;
      };
    };
    "/:unit/log": { $get: Reading<LogEntry[], { before?: string }> };
    "/:unit/used": { $get: Reading<Used[], { last?: string }> };
  }
>;
