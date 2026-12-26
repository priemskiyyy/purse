import { config } from "@priemskiyyy/purse-cli";
import { purse } from "src/purse";
import { sql } from "src/sql";

export default config({ purse, close: () => sql.end() });
