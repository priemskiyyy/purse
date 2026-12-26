import type { AllUnits } from "src/types/AllUnits";
import type { Balance } from "src/types/Balance";
import type { Duration } from "src/types/Duration";
import type { Owner } from "src/types/Owner";
import type { PurseOptions } from "src/types/PurseOptions";
import { checkOptions } from "src/utils/internal/checkOptions";
import { checkText } from "src/utils/internal/checkText";
import { createBalance } from "src/utils/internal/createBalance";
import { createInputError } from "src/utils/internal/createInputError";
import { mapUnits } from "src/utils/internal/mapUnits";
import { toMilliseconds } from "src/utils/internal/toMilliseconds";

/** A cap counts a month of at most 31 days, and whoever tries again late has to be known. */
const SHORTEST_MEMORY = "35d";

/**
 * Credits for apps with costs: given, held, charged and paid back, and never spent twice.
 *
 * @example
 * ```ts
 * export const purse = new Purse({
 *   owners: ["user", "team"],
 *   units: {
 *     credits: { allow: monthly(20), low: 5 },
 *     exports: { allow: daily(3) },
 *   },
 *   store: postgres({ sql }),
 * });
 *
 * const { credits } = purse.for({ type: "user", id: user.id });
 * ```
 */
export class Purse<
  Type extends string,
  All extends AllUnits<Type>,
  Tx = never,
> {
  options: PurseOptions<Type, All, Tx>;

  constructor(options: PurseOptions<Type, All, Tx>) {
    checkOptions(options);

    this.options = options;
  }

  #checkOwner = ({ type, id }: Owner<Type>) => {
    if (!this.options.owners.includes(type)) {
      throw createInputError(
        `"${type}" is no owner. There is ${this.options.owners.join(", ")}.`,
      );
    }

    checkText(id, "The id of an owner");
  };

  /** The balances of one owner. One owner pays, and you say which. */
  for = ({ type, id }: Owner<Type>): { [Unit in keyof All]: Balance<Tx> } => {
    const owner = { type, id };

    this.#checkOwner(owner);

    const { store, units } = this.options;

    return mapUnits(units, (name, unit) =>
      createBalance({ store, owner, name, unit }),
    );
  };

  /** Balances whose log and grants do not say the same. Always empty, or something wrote behind the back of Purse. */
  check = () => this.options.store.audit();

  /** Forgets closed work that nothing happened to for this long, and grants that ended and are empty. The log stays. After that, a name from then would run again. Says how many are gone. */
  tidy = async (older: Duration) => {
    const length = toMilliseconds(older);

    if (length < toMilliseconds(SHORTEST_MEMORY)) {
      throw createInputError(
        "`tidy` keeps at least 35 days, because a cap counts a month, and a late retry has to be known.",
      );
    }

    return this.options.store.tidy(length);
  };

  /** For an account that is deleted. Nothing stays, the log included. */
  forget = async (owner: Owner<Type>) => {
    this.#checkOwner(owner);

    await this.options.store.forget(owner);
  };
}
