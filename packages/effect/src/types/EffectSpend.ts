import type { Done, Work } from "@priemskiyyy/purse";
import type { Effect } from "effect";
import type { AlreadyDone } from "src/errors/AlreadyDone";
import type { AlreadyRunning } from "src/errors/AlreadyRunning";
import type { NotEnough } from "src/errors/NotEnough";
import type { CapOf } from "src/types/internal/CapOf";
import type { NoOther } from "src/types/internal/NoOther";

/**
 * Work that costs something. It runs only when it is paid for, and only once. Work that fails, dies or is interrupted costs nothing, and may be tried again.
 *
 * @example
 * ```ts
 * const { value, left } = yield* credits.spend(
 *   { for: `draft:${id}`, most: 50 },
 *   Effect.map(write(prompt), ({ text, used }) => ({ value: text, used })),
 * );
 * ```
 */
export type EffectSpend<OwnerError, OwnerNeeds> = {
  /** The price is known before. */
  <Value, Error, Needs, const Options extends Work & { cost: number }>(
    options: Options & NoOther<Options, Work & { cost: number }>,
    work: Effect.Effect<Value, Error, Needs>,
  ): Effect.Effect<
    Done<Value>,
    | NotEnough
    | AlreadyRunning
    | AlreadyDone
    | CapOf<Options>
    | Error
    | OwnerError,
    Needs | OwnerNeeds
  >;
  /** The price is known after. `most` is held until then. */
  <Value, Error, Needs, const Options extends Work & { most: number }>(
    options: Options & NoOther<Options, Work & { most: number }>,
    work: Effect.Effect<{ used: number; value: Value }, Error, Needs>,
  ): Effect.Effect<
    Done<Value>,
    | NotEnough
    | AlreadyRunning
    | AlreadyDone
    | CapOf<Options>
    | Error
    | OwnerError,
    Needs | OwnerNeeds
  >;
};
