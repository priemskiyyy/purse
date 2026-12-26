import type { Owner, Units } from "@priemskiyyy/purse";

/** What perk-server answers when it is asked for a limit. */
type LimitAnswer =
  | { access: "granted"; left: Units }
  | { access: "denied" }
  | { access: "unknown" };

type Perk = {
  for: (owner: Owner<"user">) => {
    check: (limit: "credits", now: { used: number }) => Promise<LimitAnswer>;
  };
};

/** Stands for the `PerkServer` of an app. `plans` is what the shops say. */
export const plans = new Map<string, LimitAnswer>();

export const perk: Perk = {
  for: ({ id }) => ({
    check: async () => plans.get(id) ?? { access: "granted", left: 20 },
  }),
};
