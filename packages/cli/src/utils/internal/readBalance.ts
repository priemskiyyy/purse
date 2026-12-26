import type { AnyPurse } from "src/types/internal/AnyPurse";
import { CommandError } from "src/utils/internal/CommandError";
import { readOwner } from "src/utils/internal/readOwner";

/** The balance that `user:ada credits` means. */
export const readBalance = (purse: AnyPurse, [who, unit = ""]: string[]) => {
  const balances = new Map(Object.entries(purse.for(readOwner(who))));
  const balance = balances.get(unit);

  if (balance === undefined) {
    throw new CommandError(
      `there is no unit "${unit}". There is ${[...balances.keys()].join(", ")}.`,
    );
  }

  return balance;
};
