/**
 * What `attack` has to know about your code.
 *
 * @example
 * ```ts
 * // The code says `spend({ for: `drawing:${request}`, cost: 10 }, …)`.
 * const findings = await attack(act, { cost: 10 });
 * ```
 */
export type AttackOptions = {
  /** What one piece of work costs, and so what `work` says that it used. The default is 5. Say it when your code has a fixed price. */
  cost?: number;
};
