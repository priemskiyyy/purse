import type { EffectBalance } from "src/types/EffectBalance";

/**
 * What `effect()` gives you: the same units, for whoever asks.
 *
 * @example
 * ```ts
 * const { credits, exports }: EffectPurse<Balances, never, CurrentUser> =
 *   effect({ purse, owner });
 * ```
 */
export type EffectPurse<Balances, OwnerError, OwnerNeeds> = {
  [Unit in keyof Balances]: EffectBalance<
    Balances[Unit],
    OwnerError,
    OwnerNeeds
  >;
};
