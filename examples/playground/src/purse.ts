import { daily, Purse } from "@priemskiyyy/purse";
import { readPlan } from "src/readPlan";
import { store } from "src/store";

export const purse = new Purse({
  owners: ["user", "team"],
  units: {
    credits: { allow: readPlan, low: 10 },
    exports: { allow: daily(3) },
  },
  store,
});
