import { addGrant } from "src/rules/addGrant";
import { ALLOWANCE_PREFIX } from "src/rules/allowancePrefix";
import { DAY } from "src/rules/day";
import { findEnd } from "src/rules/findEnd";
import { findGrant } from "src/rules/findGrant";
import { isOver } from "src/rules/isOver";
import { putGrant } from "src/rules/putGrant";
import type { Account } from "src/types/Account";
import type { Grant } from "src/types/Grant";
import type { AllowanceRule } from "src/types/internal/AllowanceRule";
import type { Name } from "src/types/Name";
import type { Step } from "src/types/Step";

const endsNoLater = ({ until }: Grant, end: number) =>
  until !== null && until < end + DAY;

/**
 * Gives what a plan gives, once for each period. A better plan in the middle adds the difference, and a worse one waits for the end.
 *
 * A plan with another end waits while a grant of at least as many units runs that ends before it, or less than a day later. So an end that moves with every question gives nothing twice, also when it is told by servers whose clocks differ. Whatever ends later than that is another plan, and nobody waits for it.
 */
export const allow = (
  account: Account,
  rule: AllowanceRule | null,
  now: number,
): Step<null> => {
  const nothing: Step<null> = { account, entries: [], answer: null };

  if (rule === null || rule.units === "unlimited" || rule.units === 0) {
    return nothing;
  }

  const { units } = rule;
  const until = findEnd(rule, now);

  if (until <= now) {
    return nothing;
  }

  // Named after its end, so that each period is given once, however often somebody asks.
  const name: Name = `${ALLOWANCE_PREFIX}${new Date(until).toISOString()}`;
  const known = findGrant(account, name);

  if (known !== undefined) {
    const more = units - known.units;

    if (more <= 0) {
      return nothing;
    }

    return {
      account: putGrant(account, { ...known, units, left: known.left + more }),
      entries: [{ kind: "raise", for: name, units: more, change: more }],
      answer: null,
    };
  }

  const hasAsMuch = account.grants.some(
    (grant) =>
      grant.for.startsWith(ALLOWANCE_PREFIX) &&
      !isOver(grant, now) &&
      grant.units >= units &&
      endsNoLater(grant, until),
  );

  if (hasAsMuch) {
    return nothing;
  }

  return addGrant(account, { for: name, units, until });
};
