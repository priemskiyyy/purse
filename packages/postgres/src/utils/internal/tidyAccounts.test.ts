import { monthly, Purse } from "@priemskiyyy/purse";
import postgresjs from "postgres";
import { createDatabase } from "src/testing/createDatabase.fixture";
import { postgres } from "src/utils/postgres";
import { expect, test } from "vitest";

test("tidy leaves what somebody has at the moment, and waits for nobody", async () => {
  const sql = postgresjs(await createDatabase("tidy"), { max: 3 });
  const store = postgres({ sql });

  const purse = new Purse({
    owners: ["user"],
    units: { credits: { allow: monthly(2) } },
    store,
  });

  const { credits } = purse.for({ type: "user", id: "ada" });

  for (const id of ["1", "2"]) {
    await credits.spend({ for: `draft:${id}`, cost: 1 }, async () => null);
  }

  await sql`update clock.passed set length = ${3_000_000_000}`;

  // `forget` takes the grants first and the holds after them, and `tidy` the other way round. If both waited, neither would ever end.
  await sql.begin(async (tx) => {
    await tx`select from purse_holds where name = 'draft:1' for update`;
    await tx`select from purse_grants for update`;

    expect(await store.tidy(1)).toBe(1);
  });

  // The work and the month that are left.
  expect(await store.tidy(1)).toBe(2);
  expect(await purse.check()).toEqual([]);

  await sql.end();
});
