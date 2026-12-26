import { acceptAnyTransaction } from "src/testing/acceptAnyTransaction";
import type { AllUnits } from "src/types/AllUnits";
import type { Duration } from "src/types/Duration";
import { toMilliseconds } from "src/utils/internal/toMilliseconds";
import { memory } from "src/utils/memory";
import { Purse } from "src/utils/Purse";

/**
 * Your owners and units, with books in memory and a clock that you move. A `tx` of your database may be given and is not used.
 *
 * @example
 * ```ts
 * const test = createTestPurse(purse);
 * const { credits } = test.customer("ada");
 *
 * await credits.spend({ for: "draft:1", cost: 5 }, writeDraft);
 * test.advance("31d");
 * expect(await credits.left()).toBe(20);
 * ```
 */
export const createTestPurse = <
  Type extends string,
  All extends AllUnits<Type>,
>(
  {
    options: { owners, units },
  }: { options: { owners: [Type, ...Type[]]; units: All } },
  { now = "2027-01-10T12:00:00Z" }: { now?: string } = {},
) => {
  const clock = { time: new Date(now).getTime() };
  const store = acceptAnyTransaction(memory({ now: () => clock.time }));
  const purse = new Purse({ owners, units, store });
  const [first] = owners;

  return {
    purse,
    /** The balances of somebody, by default of the first type of owner. */
    customer: (id: string, type = first) => purse.for({ type, id }),
    /** Moves the clock. */
    advance: (length: Duration) => {
      clock.time += toMilliseconds(length);
    },
    now: () => new Date(clock.time),
  };
};
