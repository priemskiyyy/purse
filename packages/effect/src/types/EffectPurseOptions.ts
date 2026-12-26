import type { Balance, Owner } from "@priemskiyyy/purse";
import type { Effect } from "effect";

/**
 * What `effect()` is given.
 *
 * @example
 * ```ts
 * const { credits } = effect({
 *   purse,
 *   owner: Effect.map(CurrentUser, ({ id }) => ({ type: "user", id })),
 * });
 * ```
 */
export type EffectPurseOptions<
  Type extends string,
  Balances extends { [Unit in keyof Balances]: Balance },
  OwnerError,
  OwnerNeeds,
> = {
  /** Your purse, or anything else that has balances. */
  purse: { for: (owner: Owner<Type>) => Balances; options: { units: object } };
  /** Who pays. It may need services of yours, and then `spend` needs them, too. */
  owner: Effect.Effect<Owner<NoInfer<Type>>, OwnerError, OwnerNeeds>;
};
