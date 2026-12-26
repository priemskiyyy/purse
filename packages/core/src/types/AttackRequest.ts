import type { Balance } from "src/types/Balance";

/**
 * One request of a customer, as `attack` and `stress` send it to your code.
 *
 * @example
 * ```ts
 * const act = ({ credits, request, work }: AttackRequest) =>
 *   writeDraft({ credits, request, model: work });
 * ```
 */
export type AttackRequest<Tx = unknown> = {
  credits: Balance<Tx>;
  /** Different for each request, and the same when it is sent again. */
  request: string;
  /** Stands for the model, or whatever costs you something. Says how many units it used. */
  work: () => Promise<number>;
};
