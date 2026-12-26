import { schema } from "@priemskiyyy/purse-postgres";
import { Client } from "pg";
import { CLOCK } from "src/testing/clock.fixture";

const connect = async (database: string) => {
  const { DATABASE_URL: server } = process.env;

  if (server === undefined) {
    throw new Error("`pnpm test:unit` starts a PostgreSQL for this.");
  }

  const url = new URL(server);

  url.pathname = `/${database}`;

  const client = new Client({ connectionString: url.href });

  await client.connect();

  return { client, connectionString: url.href };
};

/** Makes an empty database with the tables of Purse, and stays connected to it. */
export const createDatabase = async (name: string) => {
  const database = `purse_test_guide_${name}`;
  const { client } = await connect("postgres");

  await client.query(`drop database if exists ${database} with (force)`);
  await client.query(`create database ${database}`);
  await client.query(
    `alter database ${database} set search_path = clock, public, pg_catalog`,
  );
  await client.end();

  const { client: other, connectionString } = await connect(database);

  await other.query(CLOCK);
  // The first schema of the search path is the clock now, and the tables stay out of it.
  await other.query(`set search_path = public; ${schema}; reset search_path`);

  return { other, connectionString };
};
