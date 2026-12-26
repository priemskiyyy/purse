import postgres from "postgres";
import { env } from "src/env";

/** For the tables of the app itself. The books may be asked with another client, see `store.ts`. */
export const sql = postgres(env.DATABASE_URL, { max: 5, onnotice: () => {} });
