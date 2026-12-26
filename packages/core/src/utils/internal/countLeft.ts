import { sumLeft } from "src/rules/sumLeft";
import type { Account } from "src/types/Account";
import type { Units } from "src/types/Units";

export const countLeft = (
  account: Account,
  { isUnlimited }: { isUnlimited: boolean },
): Units => {
  if (isUnlimited) {
    return "unlimited";
  }

  return sumLeft(account);
};
