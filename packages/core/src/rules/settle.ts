import { compareEnds } from "src/rules/compareEnds";
import { giveBack } from "src/rules/giveBack";
import { isOver } from "src/rules/isOver";
import { listOpen } from "src/rules/listOpen";
import { putGrant } from "src/rules/putGrant";
import { putHold } from "src/rules/putHold";
import { sumUnits } from "src/rules/sumUnits";
import type { Account } from "src/types/Account";
import type { Entry } from "src/types/Entry";
import type { Step } from "src/types/Step";

/** Lets go of work that was not heard of within its time. */
const endHolds = (account: Account, now: number): Step<null> => {
  const entries: Entry[] = [];
  let next = account;

  for (const hold of listOpen(account)) {
    if (hold.due > now) {
      continue;
    }

    const back = giveBack(next, hold.parts, now);

    entries.push(
      { kind: "late", for: hold.for, units: hold.most, change: 0 },
      ...back.entries,
    );
    next = putHold(
      back.account,
      {
        ...hold,
        parts: [],
        closed: {
          how: "late",
          isUnlimited: sumUnits(hold.parts) < hold.most,
        },
      },
      now,
    );
  }

  return { account: next, entries, answer: null };
};

const endGrants = (account: Account, now: number): Step<null> => {
  const entries: Entry[] = [];
  let next = account;

  for (const grant of account.grants.toSorted(compareEnds)) {
    if (grant.left === 0 || !isOver(grant, now)) {
      continue;
    }

    entries.push({
      kind: "end",
      for: grant.for,
      units: grant.left,
      change: -grant.left,
    });
    next = putGrant(next, { ...grant, left: 0 });
  }

  return { account: next, entries, answer: null };
};

/** What time did since somebody looked, so no worker has to come by for the books to be right. */
export const settle = (account: Account, now: number): Step<null> => {
  const holds = endHolds(account, now);
  const grants = endGrants(holds.account, now);

  return {
    account: grants.account,
    entries: [...holds.entries, ...grants.entries],
    answer: null,
  };
};
