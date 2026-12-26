import { arrive } from "src/rules/arrive";
import { findEnd } from "src/rules/findEnd";
import { findPeriod } from "src/rules/findPeriod";
import { LARGEST } from "src/rules/largest";
import { standing } from "src/rules/standing";
import type { Asked } from "src/types/internal/Asked";
import type { AskPlan } from "src/types/internal/AskPlan";
import type { Books } from "src/types/internal/Books";
import type { Plan } from "src/types/internal/Plan";
import type { Need } from "src/types/Need";
import type { Place } from "src/types/Place";
import type { Seen } from "src/types/Seen";
import type { Store } from "src/types/Store";
import { createInputError } from "src/utils/internal/createInputError";

/** Half of what JavaScript can count, so there is always room for what a plan gives. */
const FULL = 4 * LARGEST;

/** A plan without a limit may have an end, and only the store knows what time it is. */
const hasNoLimit = ({ rule, isUnlimited }: Plan, now: number) => {
  if (rule === null) {
    return isUnlimited;
  }

  return isUnlimited && findEnd(rule, now) > now;
};

const toNeed =
  ({ grants = [], holds = [], cap }: Asked) =>
  (now: number): Need => {
    if (cap === undefined) {
      return { grants, holds, cap: null };
    }

    const { start } = findPeriod(cap.every, now, null);

    return { grants, holds, cap: { name: cap.name, since: start } };
  };

/** First what the plan gives, then what time did, and then what somebody wants. */
export const createBooks = <Tx>({
  store,
  place,
  askPlan,
}: {
  store: Store<Tx>;
  place: Place;
  /** Asked before the store, so nobody waits for a shop while a balance is locked. */
  askPlan: AskPlan;
}): Books<Tx> => ({
  change: async (asked, tx, run) => {
    const plan = await askPlan();
    const { rule } = plan;

    const decide = ({ account, now, capped }: Seen) => {
      const arrived = arrive(account, rule, now);

      const step = run(arrived.account, {
        now,
        capped,
        isUnlimited: hasNoLimit(plan, now),
      });

      const units = standing(step.account);

      // Whoever has too many already may still spend them. Otherwise the next month of a plan would lock the balance.
      if (units > FULL && units > standing(arrived.account)) {
        throw createInputError(
          "Together these are more units than one balance can count.",
        );
      }

      return { ...step, entries: [...arrived.entries, ...step.entries] };
    };

    return store.change(place, toNeed(asked), decide, tx ?? null);
  },

  look: async (run) => {
    const plan = await askPlan();
    const { rule } = plan;

    return store.look(place, toNeed({}), ({ account, now }) => {
      const arrived = arrive(account, rule, now);

      return run(arrived.account, { isUnlimited: hasNoLimit(plan, now) });
    });
  },
});
