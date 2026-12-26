import type { Allowance } from "src/types/Allowance";
import type { Owner } from "src/types/Owner";

/**
 * Something that is counted.
 *
 * @example
 * ```ts
 * const credits: Unit = { allow: monthly(20), low: 5 };
 * ```
 */
export type Unit<Type extends string = string> = {
  /** What a plan gives. It is given when somebody looks, so no job has to run. `null` gives nothing new, and what is there stays. */
  allow?:
    | Allowance
    | ((owner: Owner<Type>) => Allowance | null | Promise<Allowance | null>);
  /** A charge that gets here says `warning: "low"`, once. */
  low?: number;
};
