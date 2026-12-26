import type { TransactionSql } from "postgres";
import type { purse } from "src/purse";

/** What the work of the studio needs from outside. A test brings its own. */
export type Services = {
  /** The balances of one customer. */
  balanceOf: (user: string) => ReturnType<typeof purse.for>;
  camera: {
    /** Costs what it says. A key that was rendered before is not rendered again. */
    render: (
      script: string,
      options: { key: string },
    ) => Promise<{ url: string; credits: number }>;
  };
  stripe: {
    /** What Stripe itself has listed: `client.events.list({ created: { gte: toSeconds(since) }, types })`. */
    listEvents: (asked: {
      since: Date;
      types: string[];
    }) => AsyncIterable<object>;
  };
  db: {
    saveFilm: (tx: TransactionSql, id: string, url: string) => Promise<void>;
  };
};
