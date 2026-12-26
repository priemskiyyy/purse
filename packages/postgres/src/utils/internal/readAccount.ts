import type { Need } from "@priemskiyyy/purse";
import type { Driver } from "src/types/Driver";
import { askOne } from "src/utils/internal/askOne";
import { LATEST } from "src/utils/internal/latest";
import { parseSeen } from "src/utils/internal/parseSeen";
import { readText } from "src/utils/internal/readText";

/**
 * Work under way, and what was asked for by name. Old work is not read, however much there is. The grants of one customer are few, so all of them are looked at.
 *
 * The holds are two questions and not one with an `or`, because only then each of them finds its index.
 */
const READ = `
with asked as (
  select
    (need ->> 'now')::bigint as now,
    array(select jsonb_array_elements_text(need -> 'grants')) as grants,
    array(select jsonb_array_elements_text(need -> 'holds')) as holds,
    need ->> 'cap' as cap,
    (need ->> 'since')::bigint as since
  from (select $2::text::jsonb as need) as given
),
holds as (
  select * from purse_holds
  where account = $1::text::bigint and closed is null
  union all
  select * from purse_holds
  where account = $1::text::bigint and closed is not null
    and name = any (array(select unnest(holds) from asked))
),
every_grant as (
  select * from purse_grants where account = $1::text::bigint
),
grants as (
  select * from every_grant
  where "left" > 0
    -- Used up, and still the one of this period.
    or (name like 'allow:%' and until > (select now from asked))
    or name = any (array(select unnest(grants) from asked))
    -- Where the units go when work is let go or refunded.
    or name = any (array(
      select part ->> 'grant'
      from holds cross join jsonb_array_elements(holds.parts) as part
    ))
)
select json_build_object(
  'account', json_build_object(
    'grants', (
      select coalesce(json_agg(json_build_object(
        'for', name, 'units', units, 'left', "left", 'until', until,
        'order', "order", 'isTaken', is_taken
      )), '[]') from grants
    ),
    'holds', (
      select coalesce(json_agg(json_build_object(
        'for', name, 'most', most, 'turn', turn, 'at', at, 'due', due,
        'touched', touched, 'cap', cap, 'parts', parts, 'closed', closed
      )), '[]') from holds
    ),
    'order', (select coalesce(max("order"), 0) from every_grant)
  ),
  'capped', (
    select coalesce(sum(case
      when closed is null and due > (select now from asked) then most
      when closed ->> 'how' = 'charged' then (closed ->> 'used')::bigint
      else 0
    end), 0) from purse_holds
    where account = $1::text::bigint
      and cap = (select cap from asked)
      and at between (select since from asked) and ${LATEST}
  )
)::text as seen, coalesce(txid_current_if_assigned()::text, '') as transaction`;

export const readAccount = async <Tx>(
  driver: Driver<Tx>,
  { id, now }: { id: string; now: number },
  { grants, holds, cap }: Need,
  tx: Tx | null,
) => {
  const need = JSON.stringify({
    now,
    grants,
    holds,
    cap: cap?.name ?? null,
    since: cap?.since ?? 0,
  });

  const row = await askOne(driver, READ, [id, need], tx);

  return {
    seen: { ...parseSeen(readText(row, "seen")), now },
    transaction: readText(row, "transaction"),
  };
};
