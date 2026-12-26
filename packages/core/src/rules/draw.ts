import { compareEnds } from "src/rules/compareEnds";
import { isOver } from "src/rules/isOver";
import { putGrant } from "src/rules/putGrant";
import type { Account } from "src/types/Account";
import type { Part } from "src/types/Part";

/** Takes so many units out of the grants, and says where they came from and how many were not there. */
export const draw = (account: Account, units: number, now: number) => {
  const parts: Part[] = [];
  let next = account;
  let missing = units;

  const usable = account.grants
    .filter((grant) => !isOver(grant, now))
    .toSorted(compareEnds);

  for (const grant of usable) {
    const some = Math.min(grant.left, missing);

    if (some === 0) {
      continue;
    }

    parts.push({ grant: grant.for, units: some });
    next = putGrant(next, { ...grant, left: grant.left - some });
    missing -= some;
  }

  return { account: next, parts, missing };
};
