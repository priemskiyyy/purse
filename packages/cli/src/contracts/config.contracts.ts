import { memory, monthly, Purse } from "@priemskiyyy/purse";
import type { Config } from "src/types/Config";
import { config } from "src/utils/config";

const purse = new Purse({
  owners: ["user", "team"],
  units: { credits: { allow: monthly(20) }, exports: {} },
  store: memory(),
});

/** Every purse fits, whatever it counts and whoever owns it. */
export const verifyConfig = () => {
  config({ purse }) satisfies Config;
  config({ purse, close: async () => [] }) satisfies Config;
  config({ purse, close: () => {} }) satisfies Config;

  // @ts-expect-error there is no purse
  config({ close: () => {} });

  // @ts-expect-error the store alone is no purse
  config({ purse: memory() });

  // @ts-expect-error it has to be closed after the command, and not before
  config({ purse, close: Promise.resolve() });
};
