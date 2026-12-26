import type { Finding } from "src/types/Finding";
import type { AttackCase } from "src/types/internal/AttackCase";

/** Does one thing to the code, and lists all that could go wrong with whether it did. */
export type Attack = (
  start: (options: {
    units: number;
    work?: () => Promise<number>;
  }) => Promise<AttackCase>,
  cost: number,
) => Promise<[Finding, boolean][]>;
