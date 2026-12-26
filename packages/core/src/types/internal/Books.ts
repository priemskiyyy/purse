import type { Account } from "src/types/Account";
import type { Asked } from "src/types/internal/Asked";
import type { Moment } from "src/types/internal/Moment";
import type { Step } from "src/types/Step";

/** One balance in its store, with what its plan gives. */
export type Books<Tx> = {
  change: <Answer>(
    asked: Asked,
    tx: Tx | undefined,
    run: (account: Account, moment: Moment) => Step<Answer>,
  ) => Promise<Answer>;
  look: <Answer>(
    run: (account: Account, plan: { isUnlimited: boolean }) => Answer,
  ) => Promise<Answer>;
};
