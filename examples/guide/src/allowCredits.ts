import { monthly } from "@priemskiyyy/purse";
import type { Owner } from "@priemskiyyy/purse";
import { perk } from "src/perk";
import { match } from "ts-pattern";

export const allowCredits = async (owner: Owner<"user">) =>
  match(await perk.for(owner).check("credits", { used: 0 }))
    .with({ access: "granted" }, ({ left }) => monthly(left))
    // Nothing new. What somebody has stays theirs.
    .with({ access: "denied" }, { access: "unknown" }, () => null)
    .exhaustive();
