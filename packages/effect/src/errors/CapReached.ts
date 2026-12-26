import { Data } from "effect";

/**
 * There are credits, but this one may not spend more of them now.
 *
 * @example
 * ```ts
 * Effect.catchTag("CapReached", ({ left }) => sayWait(left));
 * ```
 */
export class CapReached extends Data.TaggedError("CapReached")<{
  unit: string;
  left: number;
}> {}
