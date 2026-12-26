import { addGrant } from "src/rules/addGrant";
import { findGrant } from "src/rules/findGrant";
import type { Account } from "src/types/Account";
import type { Step } from "src/types/Step";

/** A purchase or a present, once under its name. */
export const give = (
  account: Account,
  given: { for: string; units: number; until: number | null },
): Step<{ status: "given" } | { status: "already" }> => {
  if (findGrant(account, given.for) !== undefined) {
    return { account, entries: [], answer: { status: "already" } };
  }

  return { ...addGrant(account, given), answer: { status: "given" } };
};
