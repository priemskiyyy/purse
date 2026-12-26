import type { Unit } from "src/types/Unit";

/**
 * Everything that is counted, by its name.
 *
 * @example
 * ```ts
 * const units: AllUnits = { credits: { low: 5 }, exports: {} };
 * ```
 */
export type AllUnits<Type extends string = string> = {
  [unit: string]: Unit<Type>;
};
