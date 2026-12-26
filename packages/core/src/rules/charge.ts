import { draw } from "src/rules/draw";
import { findHold } from "src/rules/findHold";
import { giveBack } from "src/rules/giveBack";
import { putHold } from "src/rules/putHold";
import { split } from "src/rules/split";
import { sumUnits } from "src/rules/sumUnits";
import type { Account } from "src/types/Account";
import type { Entry } from "src/types/Entry";
import type { Hold } from "src/types/Hold";
import type { ChargeAnswer } from "src/types/internal/ChargeAnswer";
import type { Part } from "src/types/Part";
import type { Step } from "src/types/Step";
import { assertUnreachable } from "src/utils/internal/assertUnreachable";

type Payment = {
  account: Account;
  /** Where the units came from that are paid now. */
  parts: Part[];
  /** How many are paid. Without a limit, no grant has them, and they are counted all the same. */
  units: number;
  entries: Entry[];
};

const payFromHold = (
  account: Account,
  { parts }: Hold,
  units: number,
  now: number,
): Payment => {
  const { kept, rest } = split(parts, units);
  const back = giveBack(account, rest, now);

  return {
    account: back.account,
    parts: kept,
    units,
    entries: back.entries,
  };
};

/** It came after its time, and its units went back. So it takes what is there now. */
const payLate = (
  account: Account,
  { units, isUnlimited }: { units: number; isUnlimited: boolean },
  now: number,
): Payment => {
  if (isUnlimited) {
    return { account, parts: [], units, entries: [] };
  }

  const drawn = draw(account, units, now);

  return {
    account: drawn.account,
    parts: drawn.parts,
    units: units - drawn.missing,
    entries: [],
  };
};

/** Work is paid once, and that is final. */
export const charge = (
  account: Account,
  {
    for: name,
    used,
    isUnlimited,
  }: { for: string; used: number; isUnlimited: boolean },
  now: number,
): Step<ChargeAnswer> => {
  const say = (answer: ChargeAnswer): Step<ChargeAnswer> => ({
    account,
    entries: [],
    answer,
  });

  const pay = (known: Hold, paid: Payment): Step<ChargeAnswer> => {
    const { units, parts } = paid;
    const lost = used - units;

    return {
      account: putHold(
        paid.account,
        { ...known, parts, closed: { how: "charged", used: units, lost } },
        now,
      ),
      entries: [
        { kind: "charge", for: name, units, change: 0 - sumUnits(parts) },
        ...paid.entries,
      ],
      answer: { status: "charged", used: units, lost },
    };
  };

  const known = findHold(account, name);

  if (known === undefined) {
    return say({ status: "unknown" });
  }

  const { closed } = known;
  // The customer pays no more than what was held, whatever the work took.
  const units = Math.min(used, known.most);

  if (closed === null) {
    return pay(known, payFromHold(account, known, units, now));
  }

  if (closed.how === "late") {
    const isFree = isUnlimited || closed.isUnlimited;

    return pay(known, payLate(account, { units, isUnlimited: isFree }, now));
  }

  if (closed.how === "released") {
    return say({ status: "unknown" });
  }

  if (closed.how === "charged") {
    const { used: before, lost } = closed;

    return say({ status: "charged", used: before, lost });
  }

  if (closed.how === "refunded") {
    return say({ status: "charged", used: closed.used, lost: 0 });
  }

  return assertUnreachable(closed);
};
