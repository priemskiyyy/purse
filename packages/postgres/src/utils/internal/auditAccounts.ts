import type { Wrong } from "@priemskiyyy/purse";
import type { Driver } from "src/types/Driver";
import { readNumber } from "src/utils/internal/readNumber";
import { readText } from "src/utils/internal/readText";

/** Counts every account twice: by its log, and by its grants and what is held of them. */
const AUDIT = `
with written as (
  select account, sum(change) as units from purse_log group by account
),
granted as (
  select account, sum("left") as units from purse_grants group by account
),
held as (
  select account, sum((part ->> 'units')::bigint) as units
  from purse_holds cross join jsonb_array_elements(parts) as part
  where closed is null
  group by account
),
counted as (
  select owner_type, owner_id, unit,
    coalesce(written.units, 0) as log,
    coalesce(granted.units, 0) + coalesce(held.units, 0) as there
  from purse_accounts
    left join written on written.account = id
    left join granted on granted.account = id
    left join held on held.account = id
)
select owner_type, owner_id, unit, log::text as log, there::text as there
from counted
where log <> there
order by owner_type, owner_id, unit`;

export const auditAccounts = async <Tx>({
  query,
}: Driver<Tx>): Promise<Wrong[]> => {
  const rows = await query(AUDIT, [], null);

  return rows.map((row) => ({
    owner: { type: readText(row, "owner_type"), id: readText(row, "owner_id") },
    unit: readText(row, "unit"),
    log: readNumber(row, "log"),
    there: readNumber(row, "there"),
  }));
};
