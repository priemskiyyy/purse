import { give } from "src/rules/give";
import { refund } from "src/rules/refund";
import { settle } from "src/rules/settle";
import { take } from "src/rules/take";
import type { Given } from "src/types/Given";
import type { AskPlan } from "src/types/internal/AskPlan";
import type { BalanceParts } from "src/types/internal/BalanceParts";
import type { Owner } from "src/types/Owner";
import type { Step } from "src/types/Step";
import type { Store } from "src/types/Store";
import type { Unit } from "src/types/Unit";
import { askAgain } from "src/utils/internal/askAgain";
import { checkName } from "src/utils/internal/checkName";
import { checkPage } from "src/utils/internal/checkPage";
import { checkUnits } from "src/utils/internal/checkUnits";
import { countLeft } from "src/utils/internal/countLeft";
import { createAskPlan } from "src/utils/internal/createAskPlan";
import { createBooks } from "src/utils/internal/createBooks";
import { createLetGo } from "src/utils/internal/createLetGo";
import { createPay } from "src/utils/internal/createPay";
import { createReserve } from "src/utils/internal/createReserve";
import { createSpend } from "src/utils/internal/createSpend";
import { createStream } from "src/utils/internal/createStream";
import { describeAccount } from "src/utils/internal/describeAccount";
import { restoreAnswers } from "src/utils/internal/restoreAnswers";
import { toMilliseconds } from "src/utils/internal/toMilliseconds";
import { toTime } from "src/utils/internal/toTime";

const toEnd = (until: Date | number | null) => {
  if (until === null) {
    return null;
  }

  return toTime(until, "The end of what is given");
};

export const createBalance = <Type extends string, Tx>({
  store,
  owner,
  name: unit,
  unit: { allow, low },
}: {
  store: Store<Tx>;
  owner: Owner<Type>;
  name: string;
  unit: Unit<Type>;
}) => {
  const place = { owner, unit };
  const askPlan = createAskPlan({ owner, allow });

  const open = (ask: AskPlan): BalanceParts<Tx> => {
    const books = createBooks({ store, place, askPlan: ask });

    return {
      ...books,
      reserve: createReserve(books),
      pay: createPay(books, low),
      letGo: createLetGo(books),
      left: () => books.look(countLeft),
    };
  };

  const openForWork = () => open(askAgain(askPlan));
  const { change, look, reserve, pay, letGo, left } = open(askPlan);

  return restoreAnswers<Tx>({
    left,
    state: () => look(describeAccount),

    spend: createSpend(openForWork),
    stream: createStream(openForWork),

    hold: async ({ isAlone = false, tx, ...options }) => {
      const held = await reserve(options, { isAlone, tx });

      if (held.status === "held") {
        return { status: "held", most: held.most };
      }

      return held;
    },
    charge: pay,
    release: (options) => letGo(options, null),
    refund: async ({ for: name, tx }) => {
      checkName(name);

      return change({ holds: [name] }, tx, (account, { now }) =>
        refund(account, { for: name }, now),
      );
    },

    give: async (units, { for: name, until, tx }) => {
      checkName(name);
      checkUnits(units, "What is given");

      const end = toEnd(until);

      return change<Given>(
        { grants: [name] },
        tx,
        (account, { now, isUnlimited }): Step<Given> => {
          const given = give(account, { for: name, units, until: end });

          if (given.answer.status === "already") {
            return { ...given, answer: given.answer };
          }

          // It may have ended long ago, when an old purchase is told again.
          const settled = settle(given.account, now);

          return {
            account: settled.account,
            entries: [...given.entries, ...settled.entries],
            answer: {
              status: "given",
              left: countLeft(settled.account, { isUnlimited }),
            },
          };
        },
      );
    },
    take: async ({ for: name, tx }) => {
      checkName(name);

      return change({ grants: [name] }, tx, (account) =>
        take(account, { for: name }),
      );
    },

    log: async ({ limit = 50, before } = {}) => {
      checkPage({ limit, before });

      return store.log(place, { limit, before: before ?? null });
    },
    used: async ({ last }) => store.used(place, toMilliseconds(last)),
  });
};
