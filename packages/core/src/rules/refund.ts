import { findHold } from "src/rules/findHold";
import { giveBack } from "src/rules/giveBack";
import { putHold } from "src/rules/putHold";
import { sumUnits } from "src/rules/sumUnits";
import type { Account } from "src/types/Account";
import type { Refunded } from "src/types/Refunded";
import type { Step } from "src/types/Step";

/** The work was paid, and was no good. Its units go back where they came from, once. */
export const refund = (
  account: Account,
  { for: name }: { for: string },
  now: number,
): Step<Refunded> => {
  const known = findHold(account, name);

  if (known?.closed?.how === "refunded") {
    return { account, entries: [], answer: { status: "already" } };
  }

  if (known?.closed?.how !== "charged") {
    return { account, entries: [], answer: { status: "unknown" } };
  }

  const { used } = known.closed;
  const back = giveBack(account, known.parts, now);

  return {
    account: putHold(
      back.account,
      { ...known, parts: [], closed: { how: "refunded", used } },
      now,
    ),
    entries: [
      { kind: "refund", for: name, units: used, change: sumUnits(known.parts) },
      ...back.entries,
    ],
    answer: { status: "refunded", units: used - back.gone, ended: back.gone },
  };
};
