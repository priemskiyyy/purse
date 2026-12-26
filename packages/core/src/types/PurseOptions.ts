import type { AllUnits } from "src/types/AllUnits";
import type { Store } from "src/types/Store";

/**
 * What a purse is made of.
 *
 * @example
 * ```ts
 * const options: PurseOptions<"user", { credits: Unit }, never> = {
 *   owners: ["user"],
 *   units: { credits: {} },
 *   store,
 * };
 * ```
 */
export type PurseOptions<
  Type extends string,
  All extends AllUnits<Type>,
  Tx,
> = {
  /** Who may have a balance. */
  owners: [Type, ...Type[]];
  /** What is counted. */
  units: All;
  store: Store<Tx>;
};
