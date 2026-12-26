import { createTestPurse } from "src/testing/createTestPurse";
import type { AttackRequest } from "src/types/AttackRequest";
import type { AttackCase } from "src/types/internal/AttackCase";

/** A customer with so many credits, in books of their own. */
export const startAttack = async (
  act: (request: AttackRequest) => Promise<unknown>,
  { units, work }: { units: number; work: () => Promise<number> },
): Promise<AttackCase> => {
  const { customer, advance } = createTestPurse({
    options: { owners: ["user"], units: { credits: {} } },
  });

  // The books are new each time, and what your code keeps beside them may be older.
  const mine = crypto.randomUUID();
  const { credits } = customer("ada");
  let runs = 0;

  await credits.give(units, { for: "gift:start", until: null });

  return {
    advance,
    countRuns: () => runs,
    send: async (name) => {
      const request = `${name}-${mine}`;

      const run = async () =>
        act({
          credits,
          request,
          work: () => {
            runs += 1;

            return work();
          },
        });

      // Code may throw at a customer. What counts is what it did to the credits.
      await Promise.allSettled([run()]);
    },
    look: async () => {
      const { left, held } = await credits.state();

      return { paid: units - held - Number(left), held };
    },
  };
};
