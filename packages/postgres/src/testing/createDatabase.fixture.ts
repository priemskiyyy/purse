import { Client } from "pg";
import { CLOCK } from "src/testing/clock.fixture";
import { schema } from "src/utils/schema";

const readServer = () => {
  const { DATABASE_URL: url } = process.env;

  if (url === undefined) {
    throw new Error(
      "The tests need a PostgreSQL. `pnpm test:unit` starts one, or set DATABASE_URL to yours. They make databases of their own there, named purse_test_..., and touch no other.",
    );
  }

  return url;
};

const ask = async (url: string, questions: string[]) => {
  const client = new Client({ connectionString: url });

  await client.connect();

  try {
    for (const question of questions) {
      await client.query(question);
    }
  } finally {
    await client.end();
  }
};

/** Makes an empty database with the tables of Purse, and says where it is. */
export const createDatabase = async (name: string) => {
  const server = readServer();
  const database = `purse_test_${name}`;
  const url = new URL(server);

  url.pathname = `/${database}`;

  await ask(server, [
    `drop database if exists ${database} with (force)`,
    `create database ${database}`,
    `alter database ${database} set search_path = clock, public, pg_catalog`,
  ]);
  await ask(url.href, [CLOCK, schema]);

  return url.href;
};
