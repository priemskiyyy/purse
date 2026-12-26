import type { Driver } from "src/types/Driver";
import { askOne } from "src/utils/internal/askOne";
import { NOW } from "src/utils/internal/clock";
import { readNumber } from "src/utils/internal/readNumber";

/** Rows that somebody else has at the moment are left for the next time. It waits for nobody, so two of them never wait for each other. */
const TIDY = `
with old as (select ${NOW} - $1::text::bigint as time),
old_holds as (
  select account, name from purse_holds
  where closed is not null and touched < (select time from old)
  for update skip locked
),
old_grants as (
  select account, name from purse_grants
  where "left" = 0 and until < (select time from old)
    -- Work under way may still give something back to it, and the log says so then.
    and not exists (
      select from purse_holds cross join jsonb_array_elements(parts) as part
      where purse_holds.account = purse_grants.account
        and closed is null
        and part ->> 'grant' = purse_grants.name
    )
  for update skip locked
),
holds as (
  delete from purse_holds using old_holds
  where purse_holds.account = old_holds.account
    and purse_holds.name = old_holds.name
  returning 1
),
grants as (
  delete from purse_grants using old_grants
  where purse_grants.account = old_grants.account
    and purse_grants.name = old_grants.name
  returning 1
)
select (
  (select count(*) from holds) + (select count(*) from grants)
)::text as gone`;

export const tidyAccounts = async <Tx>(driver: Driver<Tx>, older: number) =>
  readNumber(await askOne(driver, TIDY, [`${older}`], null), "gone");
