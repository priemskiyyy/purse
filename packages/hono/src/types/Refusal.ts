/**
 * What your API says when it says no. The screen can handle every `code`.
 *
 * - `NOT_ENOUGH` (402): too little is left. Show the paywall.
 * - `CAP_REACHED` (402): there are credits, but this one may not spend more of them now.
 * - `ALREADY_RUNNING` (409): a double click. The first one is at work.
 * - `ALREADY_DONE` (409): this very request was paid before.
 *
 * @example
 * ```ts
 * const say = (refusal: Refusal) =>
 *   match(refusal)
 *     .with({ code: "NOT_ENOUGH" }, ({ missing }) => `${missing} missing`)
 *     .with({ code: "CAP_REACHED" }, ({ left }) => `${left} until tomorrow`)
 *     .with({ code: "ALREADY_RUNNING" }, () => "one moment")
 *     .with({ code: "ALREADY_DONE" }, () => "you have it already")
 *     .exhaustive();
 * ```
 */
export type Refusal =
  | { code: "NOT_ENOUGH"; unit: string; left: number; missing: number }
  | { code: "CAP_REACHED"; unit: string; left: number }
  | { code: "ALREADY_RUNNING"; unit: string; until: string }
  | { code: "ALREADY_DONE"; unit: string; used: number };
