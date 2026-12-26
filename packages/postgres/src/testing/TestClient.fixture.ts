import type { Store } from "@priemskiyyy/purse";

/** A client of one driver, as a test of the store uses it. */
export type TestClient<Transaction> = {
  store: Store<Transaction>;
  /** Asks beside every transaction. */
  ask: (text: string) => Promise<object[]>;
  /** A transaction of the app, by the client itself. */
  transaction: (
    run: (transaction: Transaction) => Promise<void>,
  ) => Promise<unknown>;
  close: () => Promise<unknown>;
};
