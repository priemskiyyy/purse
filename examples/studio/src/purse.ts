import { Purse } from "@priemskiyyy/purse";
import { postgres } from "@priemskiyyy/purse-postgres";
import { sql } from "src/sql";
import { units } from "src/units";

export const purse = new Purse({
  owners: ["user"],
  units,
  store: postgres({ sql }),
});
