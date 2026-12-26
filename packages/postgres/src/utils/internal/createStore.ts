import type { Account, Store } from "@priemskiyyy/purse";
import { PurseError } from "@priemskiyyy/purse";
import type { Driver } from "src/types/Driver";
import { auditAccounts } from "src/utils/internal/auditAccounts";
import { findAccount } from "src/utils/internal/findAccount";
import { lockAccount } from "src/utils/internal/lockAccount";
import { readAccount } from "src/utils/internal/readAccount";
import { readLog } from "src/utils/internal/readLog";
import { readUsed } from "src/utils/internal/readUsed";
import { saveStep } from "src/utils/internal/saveStep";
import { tidyAccounts } from "src/utils/internal/tidyAccounts";

const NOBODY: Account = { grants: [], holds: [], order: 0 };

export const createStore = <Tx>(driver: Driver<Tx>): Store<Tx> => ({
  change: (place, need, run, tx) => {
    const work = async (mine: Tx) => {
      const locked = await lockAccount(driver, place, mine);
      const { id, now } = locked;

      const { seen, transaction } = await readAccount(
        driver,
        { id, now },
        need(now),
        mine,
      );

      // The lock ended with its own question then, and two requests could spend the same units.
      if (transaction !== locked.transaction) {
        throw new PurseError({
          code: "INVALID_INPUT",
          message:
            "Purse: `tx` is no open transaction. Give the one that your client made, and not the client.",
        });
      }

      const step = run(seen);

      await saveStep(driver, { id, now, before: seen.account }, step, mine);

      return step.answer;
    };

    if (tx === null) {
      return driver.transaction(work);
    }

    return work(tx);
  },

  look: async (place, need, run) => {
    const { id, now } = await findAccount(driver, place);

    if (id === null) {
      return run({ account: NOBODY, now, capped: 0 });
    }

    const { seen } = await readAccount(driver, { id, now }, need(now), null);

    return run(seen);
  },

  log: (place, page) => readLog(driver, place, page),
  used: (place, last) => readUsed(driver, place, last),
  audit: () => auditAccounts(driver),
  tidy: (older) => tidyAccounts(driver, older),

  forget: async ({ type, id }) => {
    await driver.query(
      "delete from purse_accounts where owner_type = $1 and owner_id = $2",
      [type, id],
      null,
    );
  },
});
