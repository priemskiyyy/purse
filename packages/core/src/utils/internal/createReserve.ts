import { hold } from "src/rules/hold";
import type { Books } from "src/types/internal/Books";
import type { Work } from "src/types/Work";
import { checkEvery } from "src/utils/internal/checkEvery";
import { checkName } from "src/utils/internal/checkName";
import { checkText } from "src/utils/internal/checkText";
import { checkUnits } from "src/utils/internal/checkUnits";
import { toMilliseconds } from "src/utils/internal/toMilliseconds";

export const createReserve =
  <Tx>({ change }: Books<Tx>) =>
  async (
    { for: name, most, within = "10m", cap }: Work & { most: number },
    { isAlone, tx }: { isAlone: boolean; tx?: Tx | undefined },
  ) => {
    checkName(name);
    checkUnits(most, "What is held");

    if (cap !== undefined) {
      checkText(cap.name, "The name of a cap");
      checkUnits(cap.units, "A cap");
      checkEvery(cap.every);
    }

    const length = toMilliseconds(within);

    return change(
      { holds: [name], cap },
      tx,
      (account, { now, capped, isUnlimited }) =>
        hold(
          account,
          {
            for: name,
            most,
            due: now + length,
            cap: cap === undefined ? null : { ...cap, taken: capped },
            isAlone,
            isUnlimited,
          },
          now,
        ),
    );
  };
