import type { Allowance } from "src/types/Allowance";
import type { AllowanceRule } from "src/types/internal/AllowanceRule";
import { checkEvery } from "src/utils/internal/checkEvery";
import { checkUnits } from "src/utils/internal/checkUnits";
import { toTime } from "src/utils/internal/toTime";

export const toRule = ({
  units,
  every,
  since,
  until,
}: Allowance): AllowanceRule => {
  if (units !== "unlimited") {
    checkUnits(units, "What a plan gives");
  }

  if (until !== undefined) {
    return {
      kind: "until",
      units,
      until: toTime(until, "The end of what a plan gives"),
    };
  }

  checkEvery(every);

  if (since === undefined) {
    return { kind: "every", units, every, since: null };
  }

  return {
    kind: "every",
    units,
    every,
    since: toTime(since, "The beginning of a plan"),
  };
};
