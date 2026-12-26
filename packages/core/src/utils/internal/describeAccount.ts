import { compareEnds } from "src/rules/compareEnds";
import { countHeld } from "src/rules/countHeld";
import { listOpen } from "src/rules/listOpen";
import type { Account } from "src/types/Account";
import type { State } from "src/types/State";
import { countLeft } from "src/utils/internal/countLeft";

const toDate = (time: number | null) => {
  if (time === null) {
    return null;
  }

  return new Date(time);
};

export const describeAccount = (
  account: Account,
  { isUnlimited }: { isUnlimited: boolean },
): State => {
  const grants = account.grants
    .filter(({ left }) => left > 0)
    .toSorted(compareEnds);

  return {
    left: countLeft(account, { isUnlimited }),
    held: countHeld(account),
    grants: grants.map(({ for: name, units, left, until }) => ({
      for: name,
      units,
      left,
      until: toDate(until),
    })),
    holds: listOpen(account).map(({ for: name, most, due }) => ({
      for: name,
      most,
      until: new Date(due),
    })),
  };
};
