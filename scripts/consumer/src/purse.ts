import { memory, monthly, Purse } from "@priemskiyyy/purse";

export const purse = new Purse({
  owners: ["user"],
  units: { credits: { allow: monthly(20) } },
  store: memory(),
});
