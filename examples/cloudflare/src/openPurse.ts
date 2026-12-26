import { daily, monthly, Purse } from "@priemskiyyy/purse";
import { pg } from "@priemskiyyy/purse-postgres/pg";
import { env } from "cloudflare:workers";
import { Pool } from "pg";

/** A connection belongs to the request that opened it, so each request has a purse of its own. */
export const openPurse = () =>
  new Purse({
    owners: ["user"],
    units: {
      credits: { allow: monthly(100) },
      exports: { allow: daily(3) },
    },
    store: pg({
      pool: new Pool({ connectionString: env.DB.connectionString, max: 5 }),
    }),
  });
