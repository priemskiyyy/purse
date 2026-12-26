import postgres from "postgres";
import { schema } from "src/schema";

/** An empty database with the tables of the studio, beside the ones of the other tests. */
export const createDatabase = async () => {
  const { DATABASE_URL: server } = process.env;

  if (server === undefined) {
    throw new Error(
      "The tests of the studio need a PostgreSQL in DATABASE_URL.",
    );
  }

  const url = new URL(server);

  url.pathname = "/purse_test_studio";

  const admin = postgres(server, { max: 1, onnotice: () => {} });

  await admin`drop database if exists purse_test_studio with (force)`;
  await admin`create database purse_test_studio`;
  await admin.end();

  const studio = postgres(url.href, { max: 1, onnotice: () => {} });

  await studio.unsafe(schema);
  await studio.end();

  return url.href;
};
