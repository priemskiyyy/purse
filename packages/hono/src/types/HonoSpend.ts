import type { Env, MiddlewareHandler } from "hono";
import type { BlankInput } from "hono/types";
import type { NoOther } from "src/types/internal/NoOther";
import type { RefusalOf } from "src/types/internal/RefusalOf";
import type { Refused } from "src/types/internal/Refused";
import type { Price } from "src/types/Price";

/**
 * Stands in front of a route that has a price. It refuses with a `Refusal`, and an answer from 400 on costs nothing.
 *
 * @example
 * ```ts
 * app.post(
 *   "/exports/:id",
 *   spend("exports", {
 *     cost: 1,
 *     for: (context) => `export:${context.req.param("id")}`,
 *   }),
 *   makeExport,
 * );
 * ```
 */
export type HonoSpend<Unit extends string, TEnv extends Env> = <
  const Options extends Price<TEnv>,
>(
  unit: Unit,
  price: Options & NoOther<Options, Price<TEnv>>,
) => MiddlewareHandler<TEnv, string, BlankInput, Refused<RefusalOf<Options>>>;
