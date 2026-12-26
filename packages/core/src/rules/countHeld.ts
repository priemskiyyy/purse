import { listOpen } from "src/rules/listOpen";
import type { Account } from "src/types/Account";

/** By `most` and not by the parts, because work without a limit took its units from no grant. */
export const countHeld = (account: Account) =>
  listOpen(account).reduce((total, { most }) => total + most, 0);
