import type { AskPlan } from "src/types/internal/AskPlan";
import type { Plan } from "src/types/internal/Plan";

/** For work that has begun. When nobody can say the plan at its end, it is paid all the same, and nothing new is given. */
export const askAgain = (askPlan: AskPlan): AskPlan => {
  const known: { plan: Plan | null } = { plan: null };

  return async () => {
    try {
      known.plan = await askPlan();

      return known.plan;
    } catch (error) {
      if (known.plan === null) {
        throw error;
      }

      return { rule: null, isUnlimited: known.plan.isUnlimited };
    }
  };
};
