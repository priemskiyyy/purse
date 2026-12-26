import type { BalanceParts } from "src/types/internal/BalanceParts";
import type { LooseBalance } from "src/types/internal/LooseBalance";
import { checkUnits } from "src/utils/internal/checkUnits";
import { createInputError } from "src/utils/internal/createInputError";
import { repeat } from "src/utils/internal/repeat";

const isMeasured = (said: unknown): said is { used: number; value: unknown } =>
  typeof said === "object" && said !== null && "used" in said;

/** What the work used and what it made, for both kinds of prices. */
const measure = (cost: number | undefined, said: unknown) => {
  if (cost !== undefined) {
    return { used: cost, value: said };
  }

  if (!isMeasured(said)) {
    throw createInputError(
      "Work with `most` has to say what it used. Return { used, value }.",
    );
  }

  const { used, value } = said;

  checkUnits(used, "What was used");

  return { used, value };
};

export const createSpend =
  <Tx>(open: () => BalanceParts<Tx>): LooseBalance<Tx>["spend"] =>
  async ({ cost, most, ...options }, work) => {
    if (cost !== undefined && most !== undefined) {
      throw createInputError(
        "Work has a `cost` that is known before, or a `most` until it is known. Not both.",
      );
    }

    const { reserve, pay, letGo, left } = open();

    const held = await reserve(
      { ...options, most: cost ?? most ?? Number.NaN },
      { isAlone: true },
    );

    if (held.status !== "held") {
      return held;
    }

    const run = async () => {
      try {
        return measure(cost, await work());
      } catch (error) {
        // When this fails, the hold still ends by itself. What went wrong first is what matters.
        await Promise.allSettled([letGo(options, held.turn)]);

        throw error;
      }
    };

    const { used, value } = await run();
    const paid = await repeat(() => pay({ for: options.for, used }));

    if (paid.status === "unknown") {
      // Somebody released it while it ran.
      return {
        status: "done",
        value,
        used: 0,
        lost: used,
        warning: null,
        left: await left(),
      };
    }

    return { ...paid, status: "done", value };
  };
