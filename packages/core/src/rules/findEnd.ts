import { findPeriod } from "src/rules/findPeriod";
import type { AllowanceRule } from "src/types/internal/AllowanceRule";
import { assertUnreachable } from "src/utils/internal/assertUnreachable";

export const findEnd = (rule: AllowanceRule, now: number) => {
  if (rule.kind === "until") {
    return rule.until;
  }

  if (rule.kind === "every") {
    return findPeriod(rule.every, now, rule.since).end;
  }

  return assertUnreachable(rule);
};
