import type { Balance } from "@priemskiyyy/purse";
import type { LooseSpend } from "src/types/internal/LooseSpend";

// Which answers are possible follows from the options, and here they come from somebody else. `EffectSpend` says it again for them.
export function loosenSpend(balance: Balance): LooseSpend;

export function loosenSpend({ spend }: { spend: unknown }): unknown {
  return spend;
}
