import { liveTwice } from "src/testing/liveTwice";
import type { Allowance } from "src/types/Allowance";
import type { RegisterLaw } from "src/types/internal/RegisterLaw";

const LIVES = 12;

/** The rules are the same for every store. What differs is what it reads, writes, counts and sorts, and there `memory()` is right. */
export const registerTwinLaws = <Tx>(law: RegisterLaw<Tx>) => {
  for (let seed = 1; seed <= LIVES; seed += 1) {
    const plan: { now: Allowance | null } = { now: null };

    law(
      `random life ${seed}, step by step: every answer is the one of memory()`,
      (kit) => liveTwice(kit, { seed, plan }),
      { unit: { allow: () => plan.now, low: 5 } },
    );
  }
};
