import { draw } from "src/rules/draw";
import { findHold } from "src/rules/findHold";
import { putHold } from "src/rules/putHold";
import type { Account } from "src/types/Account";
import type { AskedHold } from "src/types/internal/AskedHold";
import type { HoldAnswer } from "src/types/internal/HoldAnswer";
import type { Step } from "src/types/Step";

/** The most that work may cost is set aside, so nobody else can spend it while it runs. */
export const hold = (
  account: Account,
  { for: name, most, due, cap, isAlone, isUnlimited }: AskedHold,
  now: number,
): Step<HoldAnswer> => {
  const refuse = (answer: HoldAnswer): Step<HoldAnswer> => ({
    account,
    entries: [],
    answer,
  });

  const known = findHold(account, name);

  if (known?.closed?.how === "charged" || known?.closed?.how === "refunded") {
    return refuse({ status: "already", used: known.closed.used });
  }

  if (known?.closed === null) {
    if (isAlone) {
      return refuse({ status: "running", until: new Date(known.due) });
    }

    const later = { ...known, due: Math.max(due, known.due) };

    return {
      account: putHold(account, later, now),
      entries: [],
      answer: { status: "held", most: known.most, turn: known.turn },
    };
  }

  // Work that was let go, or that nobody heard of, begins again like any other.
  if (cap !== null && cap.taken + most > cap.units) {
    return refuse({
      status: "over",
      left: Math.max(0, cap.units - cap.taken),
    });
  }

  const drawn = isUnlimited
    ? { account, parts: [], missing: 0 }
    : draw(account, most, now);

  if (drawn.missing > 0) {
    return refuse({
      status: "short",
      left: most - drawn.missing,
      missing: drawn.missing,
    });
  }

  const turn = (known?.turn ?? 0) + 1;

  const held = {
    for: name,
    most,
    turn,
    at: now,
    due,
    cap: cap?.name ?? null,
    parts: drawn.parts,
    closed: null,
  };

  return {
    account: putHold(drawn.account, held, now),
    entries: [{ kind: "hold", for: name, units: most, change: 0 }],
    answer: { status: "held", most, turn },
  };
};
