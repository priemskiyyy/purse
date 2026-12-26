import type { Context } from "hono";
import type { NoWork } from "src/types/internal/NoWork";
import type { RefusalFor } from "src/types/internal/RefusalFor";
import type { Refused } from "src/types/internal/Refused";

/**
 * Says no as `spend` does, in a route that knows its price only afterwards.
 *
 * @example
 * ```ts
 * const image = await credits.spend({ for: `image:${id}`, most: 20 }, paint);
 *
 * if (image.status !== "done") {
 *   return refuse(context, "credits", image);
 * }
 *
 * return context.json({ url: image.value });
 * ```
 */
export type HonoRefuse<Unit extends string> = <Answer extends NoWork>(
  context: Context,
  unit: Unit,
  answer: Answer,
) => Refused<RefusalFor<Answer>>;
