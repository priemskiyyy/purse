import type { Place } from "@priemskiyyy/purse";
import type { Driver } from "src/types/Driver";
import { askOne } from "src/utils/internal/askOne";
import { NOW } from "src/utils/internal/clock";
import { readNumber } from "src/utils/internal/readNumber";
import { readText } from "src/utils/internal/readText";

const FIND = `
select ${NOW}::text as now, coalesce((
  select id::text from purse_accounts
  where owner_type = $1 and owner_id = $2 and unit = $3
), '') as id`;

/** The account of somebody and the time, without waiting for anybody. An account that is not there yet has no id. */
export const findAccount = async <Tx>(
  driver: Driver<Tx>,
  { owner, unit }: Place,
) => {
  const row = await askOne(driver, FIND, [owner.type, owner.id, unit], null);
  const id = readText(row, "id");

  return { id: id === "" ? null : id, now: readNumber(row, "now") };
};
