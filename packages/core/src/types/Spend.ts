import type { Already } from "src/types/Already";
import type { Done } from "src/types/Done";
import type { NoOther } from "src/types/internal/NoOther";
import type { OverOf } from "src/types/internal/OverOf";
import type { Running } from "src/types/Running";
import type { Short } from "src/types/Short";
import type { Work } from "src/types/Work";

/**
 * Work that costs something. It runs only when it is paid for, and only once. Work that throws costs nothing, and may be tried again.
 *
 * @example
 * ```ts
 * const draft = await credits.spend(
 *   { for: `draft:${request}`, most: 50 },
 *   async () => {
 *     const answer = await model.write(prompt);
 *
 *     return { used: answer.credits, value: answer.text };
 *   },
 * );
 * ```
 */
export type Spend = {
  /** The price is known before. */
  <Value, const Options extends Work & { cost: number }>(
    options: Options & NoOther<Options, Work & { cost: number }>,
    work: () => Promise<Value>,
  ): Promise<Done<Value> | Short | Running | Already | OverOf<Options>>;
  /** The price is known after. `most` is held until then. */
  <Value, const Options extends Work & { most: number }>(
    options: Options & NoOther<Options, Work & { most: number }>,
    work: () => Promise<{ used: number; value: Value }>,
  ): Promise<Done<Value> | Short | Running | Already | OverOf<Options>>;
};
