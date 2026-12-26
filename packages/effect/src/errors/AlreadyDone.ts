import { Data } from "effect";

/**
 * This very request was paid before, and does not run again.
 *
 * @example
 * ```ts
 * Effect.catchTag("AlreadyDone", () => findDraft(id));
 * ```
 */
export class AlreadyDone extends Data.TaggedError("AlreadyDone")<{
  unit: string;
  used: number;
}> {}
