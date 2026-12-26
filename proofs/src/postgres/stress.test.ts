import { Purse } from "@priemskiyyy/purse";
import type { Balance } from "@priemskiyyy/purse";
import { stress } from "@priemskiyyy/purse/testing";
import { pg } from "@priemskiyyy/purse-postgres/pg";
import { Pool } from "pg";
import { createDatabase } from "src/testing/createDatabase.fixture";
import { afterAll, beforeAll, expect, test } from "vitest";

type Request = {
  credits: Pick<Balance, "spend">;
  request: string;
  work: () => Promise<number>;
};

const write = ({ credits, request, work }: Request) =>
  credits.spend({ for: `draft:${request}`, most: 10 }, async () => ({
    used: await work(),
    value: null,
  }));

let pool: Pool;

beforeAll(async () => {
  const connectionString = await createDatabase("stress");

  pool = new Pool({ connectionString, max: 10 });
});

afterAll(() => pool.end());

const open = () =>
  new Purse({
    owners: ["user"],
    units: { credits: {} },
    store: pg({ pool }),
  });

test.for([1, 20])(
  "many requests of %i customers at once are paid once",
  { timeout: 60_000 },
  async (customers) => {
    const purse = open();

    const report = await stress(write, {
      purse,
      owner: "user",
      unit: "credits",
      times: 1_000,
      // More than the pool has connections.
      atOnce: 40,
      customers,
    });

    expect(report).toMatchObject({ findings: [], problems: [] });
    expect(report.worked).toBeGreaterThan(500);
    expect(await purse.check()).toEqual([]);
    expect((await pool.query("select from purse_log")).rowCount).toBe(0);
  },
);
