import { createLawKit } from "src/testing/createLawKit";
import { registerBookLaws } from "src/testing/suites/registerBookLaws";
import { registerCapLaws } from "src/testing/suites/registerCapLaws";
import { registerGiveLaws } from "src/testing/suites/registerGiveLaws";
import { registerHistoryLaws } from "src/testing/suites/registerHistoryLaws";
import { registerHoldLaws } from "src/testing/suites/registerHoldLaws";
import { registerInputLaws } from "src/testing/suites/registerInputLaws";
import { registerPlanLaws } from "src/testing/suites/registerPlanLaws";
import { registerSpendLaws } from "src/testing/suites/registerSpendLaws";
import { registerStreamLaws } from "src/testing/suites/registerStreamLaws";
import { registerTidyLaws } from "src/testing/suites/registerTidyLaws";
import { registerTransactionLaws } from "src/testing/suites/registerTransactionLaws";
import { registerTwinLaws } from "src/testing/suites/registerTwinLaws";
import type { RegisterLaw } from "src/types/internal/RegisterLaw";
import type { StoreSuite } from "src/types/StoreSuite";

/**
 * Registers every law that a store has to keep, with the `test` of your own test runner. A store that passes gives nothing twice and lets nobody spend what is not there.
 *
 * @example
 * ```ts
 * testPurseStore({ name: "my store", test, create: openMyStore });
 * ```
 */
export const testPurseStore = <Tx>({ name, test, create }: StoreSuite<Tx>) => {
  const law: RegisterLaw<Tx> = (about, check, { units = 0, unit } = {}) => {
    test(`${name}: ${about}`, async () => {
      const kit = createLawKit(await create(), unit);

      if (units > 0) {
        await kit.credits.give(units, { for: "gift:start", until: null });
      }

      await check(kit);
    });
  };

  registerGiveLaws(law);
  registerSpendLaws(law);
  registerStreamLaws(law);
  registerHoldLaws(law);
  registerPlanLaws(law);
  registerCapLaws(law);
  registerBookLaws(law);
  registerTidyLaws(law);
  registerInputLaws(law);
  registerTransactionLaws(law);
  registerHistoryLaws(law);
  registerTwinLaws(law);
};
