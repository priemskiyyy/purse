import type { Store } from "@priemskiyyy/purse";

/** Where a story is written down. */
export type Books<Tx> = {
  store: Store<Tx>;
  /** The customer that it happens to. */
  id: string;
  setTime: (now: number) => Promise<void>;
};
