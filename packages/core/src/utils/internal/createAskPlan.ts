import type { AskPlan } from "src/types/internal/AskPlan";
import type { Owner } from "src/types/Owner";
import type { Unit } from "src/types/Unit";
import { toRule } from "src/utils/internal/toRule";

export const createAskPlan =
  <Type extends string>({
    owner,
    allow,
  }: {
    owner: Owner<Type>;
    allow: Unit<Type>["allow"];
  }): AskPlan =>
  async () => {
    const allowance =
      typeof allow === "function" ? await allow(owner) : (allow ?? null);

    if (allowance === null) {
      return { rule: null, isUnlimited: false };
    }

    return {
      rule: toRule(allowance),
      isUnlimited: allowance.units === "unlimited",
    };
  };
