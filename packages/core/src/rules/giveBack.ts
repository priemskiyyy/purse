import { findGrant } from "src/rules/findGrant";
import { isOver } from "src/rules/isOver";
import { putGrant } from "src/rules/putGrant";
import type { Account } from "src/types/Account";
import type { Entry } from "src/types/Entry";
import type { Part } from "src/types/Part";

/** Units go back where they came from. What came from a grant that is over is `gone`. */
export const giveBack = (account: Account, parts: Part[], now: number) => {
  const entries: Entry[] = [];
  let next = account;
  let gone = 0;

  for (const { grant: name, units } of parts) {
    const grant = findGrant(next, name);

    if (grant === undefined || isOver(grant, now)) {
      entries.push({ kind: "end", for: name, units, change: -units });
      gone += units;
      continue;
    }

    next = putGrant(next, { ...grant, left: grant.left + units });
  }

  return { account: next, entries, gone };
};
