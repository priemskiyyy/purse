/**
 * Counts what a stream costs while it is made.
 *
 * @example
 * ```ts
 * async function* write(cost: Cost) {
 *   for await (const part of model.words(prompt)) {
 *     cost.add(part.credits);
 *     yield part.text;
 *   }
 * }
 * ```
 */
export type Cost = { add: (units: number) => void };
