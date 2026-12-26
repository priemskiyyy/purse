import type { Account } from "src/types/Account";
import type { Entry } from "src/types/Entry";
import type { Place } from "src/types/Place";

/** One balance in memory. */
export type MemoryRow = {
  place: Place;
  account: Account;
  /** The oldest first. */
  log: (Entry & { id: string; at: number })[];
};
