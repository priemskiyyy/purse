import type { LawKit } from "src/types/internal/LawKit";
import type { LawOwner } from "src/types/internal/LawOwner";
import type { StoreHarness } from "src/types/StoreHarness";
import type { Unit } from "src/types/Unit";
import { toMilliseconds } from "src/utils/internal/toMilliseconds";
import { Purse } from "src/utils/Purse";

const owners: ["user", "team"] = ["user", "team"];

export const createLawKit = <Tx>(
  { store, advance, now, transaction }: StoreHarness<Tx>,
  unit: Unit<LawOwner> = {},
): LawKit<Tx> => {
  const units = { credits: unit, other: {} };
  const purse = new Purse({ owners, units, store });
  const id = `ada-${crypto.randomUUID()}`;
  const { credits, other } = purse.for({ type: "user", id });

  return {
    store,
    transaction,
    purse,
    id,
    credits,
    other,
    now,
    advance: (length) => advance(toMilliseconds(length)),
    after: async (length) => {
      const start = await now();

      return new Date(start.getTime() + toMilliseconds(length));
    },
  };
};
