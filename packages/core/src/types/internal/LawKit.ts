import type { Balance } from "src/types/Balance";
import type { Duration } from "src/types/Duration";
import type { LawOwner } from "src/types/internal/LawOwner";
import type { LawUnits } from "src/types/internal/LawUnits";
import type { StoreHarness } from "src/types/StoreHarness";
import type { Purse } from "src/utils/Purse";

/** What one law works with: an owner that nobody else has. */
export type LawKit<Tx> = Omit<StoreHarness<Tx>, "advance"> & {
  purse: Purse<LawOwner, LawUnits, Tx>;
  id: string;
  credits: Balance<Tx>;
  other: Balance<Tx>;
  advance: (length: Duration) => Promise<void>;
  /** The time so long after now. */
  after: (length: Duration) => Promise<Date>;
};
