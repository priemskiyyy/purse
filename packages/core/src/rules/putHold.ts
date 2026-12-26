import { findHold } from "src/rules/findHold";
import type { Account } from "src/types/Account";
import type { Hold } from "src/types/Hold";

/** Every hold is written through here, so `touched` cannot be forgotten. */
export const putHold = (
  account: Account,
  hold: Omit<Hold, "touched">,
  now: number,
): Account => {
  const touched = { ...hold, touched: now };

  if (findHold(account, hold.for) === undefined) {
    return { ...account, holds: [...account.holds, touched] };
  }

  const holds = account.holds.map((one) => {
    if (one.for === hold.for) {
      return touched;
    }

    return one;
  });

  return { ...account, holds };
};
