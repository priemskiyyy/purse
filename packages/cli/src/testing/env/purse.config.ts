import { memory, Purse } from "@priemskiyyy/purse";
import { config } from "src/utils/config";

if (process.env.SHOP_NAME === undefined) {
  throw new Error("SHOP_NAME is missing");
}

// An app that does not start without its environment.
export default config({
  purse: new Purse({
    owners: ["user"],
    units: { credits: {} },
    store: memory(),
  }),
});
