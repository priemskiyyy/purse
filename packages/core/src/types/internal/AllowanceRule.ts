import type { Every } from "src/types/Every";
import type { Units } from "src/types/Units";

/** An `Allowance` with its times in milliseconds. A plain value, so the clock of the store decides which month it is. */
export type AllowanceRule =
  | { kind: "every"; units: Units; every: Every; since: number | null }
  | { kind: "until"; units: Units; until: number };
