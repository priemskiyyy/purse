import type { LawOwner } from "src/types/internal/LawOwner";
import type { Unit } from "src/types/Unit";

/** What the laws count. */
export type LawUnits = { credits: Unit<LawOwner>; other: Unit<LawOwner> };
