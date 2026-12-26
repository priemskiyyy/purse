import type { Balance } from "src/types/Balance";
import type { LooseBalance } from "src/types/internal/LooseBalance";

// Which answers are possible follows from the options, and TypeScript cannot follow that through the code that gives them. The contracts check it from outside.
export function restoreAnswers<Tx>(balance: LooseBalance<Tx>): Balance<Tx>;

export function restoreAnswers(balance: unknown): unknown {
  return balance;
}
