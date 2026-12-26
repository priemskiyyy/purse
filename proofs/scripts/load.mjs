import { Purse } from "@priemskiyyy/purse";
import { stress } from "@priemskiyyy/purse/testing";
import { postgres as store, schema } from "@priemskiyyy/purse-postgres";
import { pg } from "@priemskiyyy/purse-postgres/pg";
import { Pool } from "pg";
import postgres from "postgres";

// How fast it is on this machine: node scripts/with-postgres.mjs pnpm --filter purse-proofs load
// It runs what is built, so build first.

const { DATABASE_URL: server } = process.env;

if (server === undefined) {
  throw new Error("Set DATABASE_URL to a PostgreSQL for tests.");
}

const CONNECTIONS = 20;
const TIMES = 5_000;
const admin = postgres(server, { max: 1, onnotice: () => {} });

await admin`drop database if exists purse_load with (force)`;
await admin`create database purse_load`;
await admin.end();

const url = new URL(server);

url.pathname = "/purse_load";

const sql = postgres(url.href, { max: CONNECTIONS, onnotice: () => {} });
const pool = new Pool({ connectionString: url.href, max: CONNECTIONS });

await sql.unsafe(schema);

const STORES = { postgres: store({ sql }), pg: pg({ pool }) };

const CROWDS = [
  { customers: 1, atOnce: 1 },
  { customers: 1, atOnce: 20 },
  { customers: 1_000, atOnce: 20 },
  { customers: 1_000, atOnce: 100 },
];

const act = ({ credits, request, work }) =>
  credits.spend({ for: `draft:${request}`, most: 10 }, async () => ({
    used: await work(),
    value: null,
  }));

for (const [name, chosen] of Object.entries(STORES)) {
  const purse = new Purse({
    owners: ["user"],
    units: { credits: {} },
    store: chosen,
  });

  const where = { purse, owner: "user", unit: "credits" };

  // The first one opens the connections, and does not count.
  await stress(act, { ...where, times: 200, atOnce: CONNECTIONS });

  for (const crowd of CROWDS) {
    const report = await stress(act, { ...where, ...crowd, times: TIMES });
    const { perSecond, waited, findings, problems } = report;

    if (findings.length > 0 || problems.length > 0) {
      console.error(report);
      process.exitCode = 1;
    }

    console.log(
      `${name.padEnd(9)} ${`${crowd.customers}`.padStart(5)} customers, ${`${crowd.atOnce}`.padStart(3)} at once: ${`${perSecond}`.padStart(5)} a second, half within ${waited.p50} ms, 99 of 100 within ${waited.p99} ms`,
    );
  }
}

await sql.end();
await pool.end();
