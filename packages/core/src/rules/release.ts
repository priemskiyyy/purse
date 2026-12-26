import { findHold } from "src/rules/findHold";
import { giveBack } from "src/rules/giveBack";
import { putHold } from "src/rules/putHold";
import type { Account } from "src/types/Account";
import type { Released } from "src/types/Released";
import type { Step } from "src/types/Step";
import { assertUnreachable } from "src/utils/internal/assertUnreachable";

/**
 * The work did not happen, and may be tried again under its name.
 *
 * `turn` says which hold is meant. A server that was too slow has an old turn, and lets go of nothing that another one holds now. `null` means whichever there is.
 */
export const release = (
  account: Account,
  { for: name, turn }: { for: string; turn: number | null },
  now: number,
): Step<Released> => {
  const say = (answer: Released): Step<Released> => ({
    account,
    entries: [],
    answer,
  });

  const known = findHold(account, name);

  if (known === undefined) {
    return say({ status: "unknown" });
  }

  const { closed } = known;

  if (closed?.how === "charged" || closed?.how === "refunded") {
    return say({ status: "charged", used: closed.used });
  }

  // What this server held was let go long ago. The hold that is there now is of another one.
  if (turn !== null && known.turn !== turn) {
    return say({ status: "released" });
  }

  if (closed === null) {
    const back = giveBack(account, known.parts, now);

    return {
      account: putHold(
        back.account,
        { ...known, parts: [], closed: { how: "released" } },
        now,
      ),
      entries: [
        { kind: "release", for: name, units: known.most, change: 0 },
        ...back.entries,
      ],
      answer: { status: "released" },
    };
  }

  if (closed.how === "late") {
    // Its units are back already. From now on it cannot be charged either.
    return {
      account: putHold(account, { ...known, closed: { how: "released" } }, now),
      entries: [],
      answer: { status: "released" },
    };
  }

  if (closed.how === "released") {
    return say({ status: "released" });
  }

  return assertUnreachable(closed);
};
