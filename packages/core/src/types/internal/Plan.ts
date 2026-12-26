import type { AllowanceRule } from "src/types/internal/AllowanceRule";

/** What `allow` said. */
export type Plan = {
  /** `null` gives nothing new. */
  rule: AllowanceRule | null;
  isUnlimited: boolean;
};
