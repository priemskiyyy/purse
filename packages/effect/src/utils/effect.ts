import type { Balance, Owner } from "@priemskiyyy/purse";
import { Effect } from "effect";
import type { EffectPurse } from "src/types/EffectPurse";
import type { EffectPurseOptions } from "src/types/EffectPurseOptions";
import { createSpend } from "src/utils/internal/createSpend";
import { createStream } from "src/utils/internal/createStream";

/**
 * Credits in Effect. Each reason why work did not run is an error with a tag, and work that fails, dies or is interrupted costs nothing.
 *
 * @example
 * ```ts
 * const { credits } = effect({
 *   purse,
 *   owner: Effect.map(CurrentUser, ({ id }) => ({ type: "user", id })),
 * });
 *
 * const draft = Effect.gen(function* () {
 *   const { value } = yield* credits.spend(
 *     { for: `draft:${id}`, most: 50 },
 *     write(prompt),
 *   );
 *
 *   return value;
 * });
 * ```
 */
export function effect<
  Type extends string,
  Balances extends { [Unit in keyof Balances]: Balance },
  OwnerError,
  OwnerNeeds,
>(
  options: EffectPurseOptions<Type, Balances, OwnerError, OwnerNeeds>,
): EffectPurse<Balances, OwnerError, OwnerNeeds>;

export function effect<OwnerError, OwnerNeeds>({
  purse,
  owner,
}: {
  purse: {
    for: (owner: Owner) => { [unit: string]: Balance };
    options: { units: object };
  };
  owner: Effect.Effect<Owner, OwnerError, OwnerNeeds>;
}): object {
  const createBalance = (unit: string): [string, object] => {
    const balance = Effect.flatMap(owner, (who) => {
      const { [unit]: mine } = purse.for(who);

      if (mine === undefined) {
        return Effect.die(`Purse: there is no unit "${unit}".`);
      }

      return Effect.succeed(mine);
    });

    const ask = <Value>(run: (mine: Balance) => Promise<Value>) =>
      Effect.flatMap(balance, (mine) => Effect.promise(() => run(mine)));

    return [
      unit,
      {
        spend: createSpend({ unit, balance }),
        stream: createStream({ unit, balance }),
        ask,
      },
    ];
  };

  const { units } = purse.options;

  return Object.fromEntries(Object.keys(units).map(createBalance));
}
