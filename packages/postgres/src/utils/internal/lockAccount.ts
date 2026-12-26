import type { Place } from "@priemskiyyy/purse";
import type { Driver } from "src/types/Driver";
import { askOne } from "src/utils/internal/askOne";
import { NOW } from "src/utils/internal/clock";
import { readNumber } from "src/utils/internal/readNumber";
import { readText } from "src/utils/internal/readText";

/** The update locks the row until the transaction ends, and reads the clock after the waiting. The time of an account never goes back, also when the clock does. */
const LOCK = `
insert into purse_accounts as known (owner_type, owner_id, unit, touched)
values ($1, $2, $3, ${NOW})
on conflict (owner_type, owner_id, unit)
  do update set touched = greatest(known.touched, ${NOW})
returning known.id::text as id, known.touched::text as now,
  txid_current()::text as transaction`;

/** From here on, nobody else changes this balance before the transaction ends. */
export const lockAccount = async <Tx>(
  driver: Driver<Tx>,
  { owner, unit }: Place,
  tx: Tx,
) => {
  const row = await askOne(driver, LOCK, [owner.type, owner.id, unit], tx);

  return {
    id: readText(row, "id"),
    now: readNumber(row, "now"),
    transaction: readText(row, "transaction"),
  };
};
