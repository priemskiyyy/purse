import { charge } from "src/rules/charge";
import { standing } from "src/rules/standing";
import type { Charged } from "src/types/Charged";
import type { Books } from "src/types/internal/Books";
import type { Name } from "src/types/Name";
import { checkName } from "src/utils/internal/checkName";
import { checkUnits } from "src/utils/internal/checkUnits";
import { countLeft } from "src/utils/internal/countLeft";
import { findWarning } from "src/utils/internal/findWarning";

export const createPay =
  <Tx>({ change }: Books<Tx>, low: number | undefined) =>
  async ({
    for: name,
    used,
    tx,
  }: {
    for: Name;
    used: number;
    tx?: Tx | undefined;
  }) => {
    checkName(name);
    checkUnits(used, "What was used");

    return change<Charged>(
      { holds: [name] },
      tx,
      (account, { now, isUnlimited }) => {
        const step = charge(account, { for: name, used, isUnlimited }, now);
        const { answer } = step;

        if (answer.status === "unknown") {
          return { ...step, answer };
        }

        const warn = () => {
          if (isUnlimited) {
            return null;
          }

          return findWarning({
            before: standing(account),
            after: standing(step.account),
            low,
          });
        };

        return {
          ...step,
          answer: {
            status: "charged",
            used: answer.used,
            lost: answer.lost,
            left: countLeft(step.account, { isUnlimited }),
            warning: warn(),
          },
        };
      },
    );
  };
