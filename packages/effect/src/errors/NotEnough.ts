import { Data } from "effect";

/**
 * Too little is left, so nothing ran. Show the paywall.
 *
 * @example
 * ```ts
 * Effect.catchTag("NotEnough", ({ missing }) => showPaywall(missing));
 * ```
 */
export class NotEnough extends Data.TaggedError("NotEnough")<{
  unit: string;
  left: number;
  missing: number;
}> {}
