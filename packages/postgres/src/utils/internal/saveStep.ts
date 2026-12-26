import type { Account, Step } from "@priemskiyyy/purse";
import type { Driver } from "src/types/Driver";

/** One statement for everything, so that it is one trip to the database and not one for each row. */
const SAVE = `
with given as (select $2::text::jsonb as step),
grants as (
  insert into purse_grants
    (account, name, units, "left", until, "order", is_taken)
  select $1::text::bigint, one."for", one.units, one."left", one.until,
    one."order", one."isTaken"
  from given cross join jsonb_to_recordset(step -> 'grants') as one(
    "for" text, units bigint, "left" bigint, until bigint, "order" bigint,
    "isTaken" boolean
  )
  on conflict (account, name) do update set
    units = excluded.units,
    "left" = excluded."left",
    is_taken = excluded.is_taken
),
holds as (
  insert into purse_holds
    (account, name, most, turn, at, due, touched, cap, parts, closed)
  select $1::text::bigint, one."for", one.most, one.turn, one.at, one.due,
    one.touched, one.cap, one.parts, nullif(one.closed, 'null'::jsonb)
  from given cross join jsonb_to_recordset(step -> 'holds') as one(
    "for" text, most bigint, turn bigint, at bigint, due bigint,
    touched bigint, cap text, parts jsonb, closed jsonb
  )
  on conflict (account, name) do update set
    most = excluded.most,
    turn = excluded.turn,
    at = excluded.at,
    due = excluded.due,
    touched = excluded.touched,
    cap = excluded.cap,
    parts = excluded.parts,
    closed = excluded.closed
)
insert into purse_log (account, kind, name, units, change, at)
select $1::text::bigint, one.kind, one."for", one.units, one.change,
  (step ->> 'now')::bigint
from given
  cross join jsonb_array_elements(step -> 'entries')
    with ordinality as line(value, place)
  cross join jsonb_to_record(line.value) as one(
    kind text, "for" text, units bigint, change bigint
  )
order by line.place`;

/** What a rule did not touch is the same object as before. */
const listChanged = <One>(before: One[], after: One[]) => {
  const known = new Set(before);

  return after.filter((one) => !known.has(one));
};

export const saveStep = async <Tx>(
  { query }: Driver<Tx>,
  { id, now, before }: { id: string; now: number; before: Account },
  { account, entries }: Step<unknown>,
  tx: Tx,
) => {
  const grants = listChanged(before.grants, account.grants);
  const holds = listChanged(before.holds, account.holds);

  if (grants.length + holds.length + entries.length === 0) {
    return;
  }

  await query(SAVE, [id, JSON.stringify({ now, grants, holds, entries })], tx);
};
