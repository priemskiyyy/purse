import { listOpen } from "src/rules/listOpen";
import { sumLeft } from "src/rules/sumLeft";
import { sumUnits } from "src/rules/sumUnits";
import type { Account } from "src/types/Account";

/** All that is there, if every work under way were let go. The log says the same, or something is wrong. */
export const standing = (account: Account) =>
  sumLeft(account) + sumUnits(listOpen(account).flatMap(({ parts }) => parts));
