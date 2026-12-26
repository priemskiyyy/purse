import type { Balance, Duration, Owner, Wrong } from "@priemskiyyy/purse";

/** Any purse, whatever it counts and whoever owns it. It checks itself who is no owner. */
export type AnyPurse = {
  for: (owner: Owner) => { [unit: string]: Balance };
  check: () => Promise<Wrong[]>;
  tidy: (older: Duration) => Promise<number>;
  forget: (owner: Owner) => Promise<void>;
};
