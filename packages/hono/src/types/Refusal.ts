/**
 * What your API says when it says no: the answer of `spend`, with the unit that it is about. A moment is written in milliseconds. The screen can handle every `status`.
 *
 * - `short` (402): too little is left. Show the paywall.
 * - `over` (402): there are credits, but this one may not spend more of them now.
 * - `running` (409): a double click. The first one is at work.
 * - `already` (409): this very request was paid before.
 *
 * @example
 * ```ts
 * const say = (refusal: Refusal) =>
 *   match(refusal)
 *     .with({ status: "short" }, ({ missing }) => `${missing} missing`)
 *     .with({ status: "over" }, ({ left }) => `${left} until tomorrow`)
 *     .with({ status: "running" }, () => "one moment")
 *     .with({ status: "already" }, () => "you have it already")
 *     .exhaustive();
 * ```
 */
export type Refusal =
  | { status: "short"; unit: string; left: number; missing: number }
  | { status: "over"; unit: string; left: number }
  | { status: "running"; unit: string; until: number }
  | { status: "already"; unit: string; used: number };
