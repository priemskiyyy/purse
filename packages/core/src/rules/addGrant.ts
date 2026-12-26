import type { Account } from "src/types/Account";
import type { Step } from "src/types/Step";

export const addGrant = (
  account: Account,
  {
    for: name,
    units,
    until,
  }: { for: string; units: number; until: number | null },
): Step<null> => {
  const order = account.order + 1;

  const grant = {
    for: name,
    units,
    left: units,
    until,
    order,
    isTaken: false,
  };

  return {
    account: { ...account, order, grants: [...account.grants, grant] },
    entries: [{ kind: "give", for: name, units, change: units }],
    answer: null,
  };
};
