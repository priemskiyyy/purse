import type { Store } from "@priemskiyyy/purse";
import { postgres } from "@priemskiyyy/purse-postgres";
import { drizzle } from "@priemskiyyy/purse-postgres/drizzle";
import { kysely } from "@priemskiyyy/purse-postgres/kysely";
import { pg } from "@priemskiyyy/purse-postgres/pg";
import { drizzle as openDrizzle } from "drizzle-orm/node-postgres";
import { Kysely, PostgresDialect } from "kysely";
import { Pool } from "pg";
import type { env } from "src/env";
import { sql } from "src/sql";
import { match } from "ts-pattern";

type Client = (typeof env)["CLIENT"];

type Opened = { store: Store; close: () => Promise<unknown> };

/** The books with one of four clients. All of them may be at work on one database at the same time. */
export const openStore = (client: Client, connectionString: string): Opened => {
  if (client === "postgres") {
    return { store: postgres({ sql }), close: async () => {} };
  }

  const pool = new Pool({ connectionString, max: 10 });
  const close = () => pool.end();

  // Kysely and Drizzle do not listen when PostgreSQL starts again, and Node would end the process.
  const report = () => {};

  pool.on("error", report);
  pool.on("connect", (connection) => connection.on("error", report));

  return match(client)
    .with("pg", () => ({ store: pg({ pool }), close }))
    .with("kysely", () => {
      const db = new Kysely<object>({ dialect: new PostgresDialect({ pool }) });

      return { store: kysely({ db }), close };
    })
    .with("drizzle", () => {
      const db = openDrizzle({ client: pool });

      return { store: drizzle({ db }), close };
    })
    .exhaustive();
};
