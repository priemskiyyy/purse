import { allow } from "src/rules/allow";
import { settle } from "src/rules/settle";
import type { Account } from "src/types/Account";
import type { AllowanceRule } from "src/types/internal/AllowanceRule";
import type { Step } from "src/types/Step";

/** What has to happen before anything else: first what the plan gives, then what time did. All other rules count on it. */
export const arrive = (
  account: Account,
  rule: AllowanceRule | null,
  now: number,
): Step<null> => {
  const given = allow(account, rule, now);
  const settled = settle(given.account, now);

  return {
    account: settled.account,
    entries: [...given.entries, ...settled.entries],
    answer: null,
  };
};
