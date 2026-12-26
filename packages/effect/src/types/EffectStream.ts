import type { Cost, Work } from "@priemskiyyy/purse";
import type { Stream } from "effect";
import type { AlreadyDone } from "src/errors/AlreadyDone";
import type { AlreadyRunning } from "src/errors/AlreadyRunning";
import type { NotEnough } from "src/errors/NotEnough";
import type { CapOf } from "src/types/internal/CapOf";
import type { NoOther } from "src/types/internal/NoOther";

/**
 * A stream that costs something. What was made until the end is paid, however it ends, and a stream that made nothing costs nothing.
 *
 * @example
 * ```ts
 * const words = credits.stream({ for: `draft:${id}`, most: 50 }, (cost) =>
 *   Stream.tap(write(prompt), ({ used }) => Effect.sync(() => cost.add(used))),
 * );
 * ```
 */
export type EffectStream<OwnerError, OwnerNeeds> = <
  Value,
  Error,
  Needs,
  const Options extends Work & { most: number },
>(
  options: Options & NoOther<Options, Work & { most: number }>,
  work: (cost: Cost) => Stream.Stream<Value, Error, Needs>,
) => Stream.Stream<
  Value,
  | NotEnough
  | AlreadyRunning
  | AlreadyDone
  | CapOf<Options>
  | Error
  | OwnerError,
  Needs | OwnerNeeds
>;
