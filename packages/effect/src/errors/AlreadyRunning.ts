import { Data } from "effect";

/**
 * A double click. The first one is at work until then, at most.
 *
 * @example
 * ```ts
 * Effect.catchTag("AlreadyRunning", ({ until }) => sayWait(until));
 * ```
 */
export class AlreadyRunning extends Data.TaggedError("AlreadyRunning")<{
  unit: string;
  until: Date;
}> {}
