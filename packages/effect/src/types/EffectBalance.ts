import type { Effect } from "effect";
import type { EffectSpend } from "src/types/EffectSpend";
import type { EffectStream } from "src/types/EffectStream";

/**
 * The credits of whoever asks.
 *
 * @example
 * ```ts
 * const left = yield* credits.ask((mine) => mine.left());
 * ```
 */
export type EffectBalance<Mine, OwnerError, OwnerNeeds> = {
  spend: EffectSpend<OwnerError, OwnerNeeds>;
  stream: EffectStream<OwnerError, OwnerNeeds>;
  /** Everything else that a balance can do, as an effect. A database that fails is a defect, and no error that you handle. */
  ask: <Value>(
    run: (mine: Mine) => Promise<Value>,
  ) => Effect.Effect<Value, OwnerError, OwnerNeeds>;
};
