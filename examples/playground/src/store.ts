import { env } from "src/env";
import { openStore } from "src/openStore";
import { sql } from "src/sql";

const opened = openStore(env.CLIENT, env.DATABASE_URL);

export const { store } = opened;

export const close = async () => {
  await opened.close();
  await sql.end();
};
