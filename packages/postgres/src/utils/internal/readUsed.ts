import type { Place, Used } from "@priemskiyyy/purse";
import type { Driver } from "src/types/Driver";
import { NOW } from "src/utils/internal/clock";
import { LATEST } from "src/utils/internal/latest";
import { readNumber } from "src/utils/internal/readNumber";
import { readText } from "src/utils/internal/readText";

/** Work that was refunded is not in it. After `tidy` a name can be charged again, so a refund takes only the charge right before it out. */
const READ = `
with lines as (
  select kind, units, at, split_part(name, ':', 1) as work,
    lead(kind) over (partition by name order by id) as next
  from purse_log
  where account = (
      select id from purse_accounts
      where owner_type = $1 and owner_id = $2 and unit = $3
    )
    and kind in ('charge', 'refund')
    -- A select of its own, because no index can be asked for a time that moves with every row.
    and at between (select ${NOW} - $4::text::bigint) and ${LATEST}
)
select
  to_char(to_timestamp(at / 1000.0) at time zone 'UTC', 'YYYY-MM-DD') as day,
  work as kind,
  sum(units)::text as units
from lines
where kind = 'charge' and units > 0 and next is distinct from 'refund'
group by 1, 2
order by 1, work collate "C"`;

export const readUsed = async <Tx>(
  { query }: Driver<Tx>,
  { owner, unit }: Place,
  last: number,
): Promise<Used[]> => {
  const rows = await query(READ, [owner.type, owner.id, unit, `${last}`], null);

  return rows.map((row) => ({
    day: readText(row, "day"),
    kind: readText(row, "kind"),
    units: readNumber(row, "units"),
  }));
};
