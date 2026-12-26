import type { LawKit } from "src/types/internal/LawKit";
import type { LawOwner } from "src/types/internal/LawOwner";
import type { Unit } from "src/types/Unit";

/** Registers one law of a store. `units` are given to begin with, under `gift:start`. */
export type RegisterLaw<Tx> = (
  name: string,
  check: (kit: LawKit<Tx>) => Promise<void>,
  options?: { units?: number; unit?: Unit<LawOwner> },
) => void;
