import type { Cap, Duration, Name } from "@priemskiyyy/purse";
import { monthly, Purse } from "@priemskiyyy/purse";
import { postgres } from "@priemskiyyy/purse-postgres";
import postgresjs from "postgres";
import { createDatabase } from "src/testing/createDatabase.fixture";
import { afterAll, beforeAll, expect, test } from "vitest";

const PIECES = 150_000;

const sql = postgresjs(await createDatabase("history"), {
  // Each connection counts for itself what it read.
  max: 1,
  onnotice: () => {},
});

const purse = new Purse({
  owners: ["user"],
  units: { credits: { allow: monthly(1_000) } },
  store: postgres({ sql }),
});

const { credits } = purse.for({ type: "user", id: "ada" });
const cap: Cap = { name: "member:bob", units: 900_000, every: "month" };

/** Work of a whole year, some every minute, that was held, charged and mostly forgotten by everybody. */
const YEAR = `
with ada as (select id from purse_accounts),
work as (
  select n, 'draft:old-' || n as name,
    floor(extract(epoch from clock_timestamp()) * 1000)::bigint
      - (365::bigint * 86400000 * n / ${PIECES}) as at
  from generate_series(1, ${PIECES}) as n
),
holds as (
  insert into purse_holds
  select ada.id, name, 5, 1, at, at + 600000, at + 1000, 'member:ann', '[]',
    '{"how": "charged", "used": 3, "lost": 0}'
  from work cross join ada
),
grants as (
  insert into purse_grants
  select ada.id, 'gift:old-' || n, 5, 0, null, -n, false
  from generate_series(1, 400) as n cross join ada
),
given as (
  insert into purse_log (account, kind, name, units, change, at)
  select ada.id, 'give', 'gift:old-' || n, ${PIECES} * 3 / 400, ${PIECES} * 3 / 400, 0
  from generate_series(1, 400) as n cross join ada
)
insert into purse_log (account, kind, name, units, change, at)
select ada.id, kind, name, 3, change, at
from work cross join ada
  cross join (values ('hold', 0), ('charge', -3)) as line(kind, change)`;

/** How many rows PostgreSQL looks at for one piece of work. That is the same on every machine, and a time is not. */
const countRows = async (id: string) => {
  const name: Name = `draft:${id}`;

  return sql.begin(async (tx) => {
    const count = async () => {
      const [row] = await tx<{ rows: number }[]>`
        select sum(seq_tup_read + coalesce(idx_tup_fetch, 0))::int as rows
        from pg_stat_xact_user_tables where relname like 'purse_%'`;

      return row?.rows ?? 0;
    };

    const before = await count();

    await credits.hold({ for: name, most: 5, cap, tx });
    await credits.charge({ for: name, used: 3, tx });

    return (await count()) - before;
  });
};

/** The same for the chart, which takes no `tx`. */
const countUsed = async () => {
  const count = async () => {
    await sql`select pg_stat_force_next_flush()`;

    const [row] = await sql<{ rows: number }[]>`
      select sum(seq_tup_read + coalesce(idx_tup_fetch, 0))::int as rows
      from pg_stat_user_tables where relname like 'purse_%'`;

    return row?.rows ?? 0;
  };

  const before = await count();

  await credits.used({ last: "30d" });

  return (await count()) - before;
};

const measure = async (run: () => Promise<unknown>) => {
  const start = performance.now();

  for (let one = 0; one < 20; one += 1) {
    await run();
  }

  return Number(((performance.now() - start) / 20).toFixed(1));
};

const measureAll = async (name: string) => {
  let count = 0;
  const last: Duration = "30d";

  return {
    spend: await measure(() => {
      count += 1;

      return credits.spend(
        { for: `draft:${name}-${count}`, cost: 1, cap },
        async () => 1,
      );
    }),
    left: await measure(() => credits.left()),
    log: await measure(() => credits.log({ limit: 50 })),
    used: await measure(() => credits.used({ last })),
  };
};

beforeAll(async () => {
  await credits.give(1_000, { for: "gift:a", until: null });
}, 60_000);

afterAll(() => sql.end());

test(
  `${PIECES} old pieces of work make nothing slower`,
  { timeout: 120_000 },
  async ({ annotate }) => {
    const fresh = await countRows("fresh");
    const freshTimes = await measureAll("fresh");

    // PostgreSQL counts the rows by itself now and then. This is the worst moment for it: all that it knows is a small table where every row has this cap.
    await sql`analyze`;
    await sql.unsafe(YEAR);

    const uncounted = await countRows("uncounted");
    const uncountedUsed = await countUsed();

    await sql`analyze`;

    const counted = await countRows("counted");
    const countedUsed = await countUsed();
    const times = await measureAll("year");

    await annotate(
      JSON.stringify({
        ...{ fresh, uncounted, counted, uncountedUsed, countedUsed },
        ...{ freshTimes, times },
      }),
    );

    // Two questions, and each of them reads the grants, which are 402.
    expect(uncounted).toBeLessThan(fresh + 900);
    expect(counted).toBeLessThan(fresh + 900);
    // One month of twelve.
    expect(uncountedUsed).toBeLessThan(PIECES / 11);
    expect(countedUsed).toBeLessThan(PIECES / 11);
    expect(await purse.check()).toEqual([]);
  },
);
