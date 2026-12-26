import type { Balance, Owner } from "@priemskiyyy/purse";

/** Any purse, whoever owns it. */
export type LoosePurse<Unit extends string = string> = {
  for: (owner: Owner) => { [Name in Unit]: Balance };
};
