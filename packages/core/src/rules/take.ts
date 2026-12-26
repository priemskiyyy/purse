import { findGrant } from "src/rules/findGrant";
import { putGrant } from "src/rules/putGrant";
import type { Account } from "src/types/Account";
import type { Step } from "src/types/Step";
import type { Taken } from "src/types/Taken";

/** A purchase was paid back. What is held of it does not come back later either. */
export const take = (
  account: Account,
  { for: name }: { for: string },
): Step<Taken> => {
  const grant = findGrant(account, name);

  if (grant === undefined) {
    return { account, entries: [], answer: { status: "unknown" } };
  }

  if (grant.isTaken) {
    return { account, entries: [], answer: { status: "already" } };
  }

  const { units, left } = grant;

  return {
    account: putGrant(account, { ...grant, left: 0, isTaken: true }),
    entries: [{ kind: "take", for: name, units: left, change: 0 - left }],
    answer: { status: "taken", units: left, missing: units - left },
  };
};
