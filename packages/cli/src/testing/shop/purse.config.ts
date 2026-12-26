import { monthly, Purse } from "@priemskiyyy/purse";
import { postgres } from "@priemskiyyy/purse-postgres";
import postgresjs from "postgres";
import { config } from "src/utils/config";

const { SHOP_DATABASE: url = "" } = process.env;
const sql = postgresjs(url, { onnotice: () => {} });

// The app of `purse.test.ts`, as somebody would have it.
export default config({
  purse: new Purse({
    owners: ["user"],
    units: { credits: { allow: monthly(20) }, exports: {} },
    store: postgres({ sql }),
  }),
  close: () => sql.end(),
});
