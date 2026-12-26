import type { Charged } from "src/types/Charged";
import type { BalanceParts } from "src/types/internal/BalanceParts";
import type { LooseBalance } from "src/types/internal/LooseBalance";
import { checkUnits } from "src/utils/internal/checkUnits";
import { repeat } from "src/utils/internal/repeat";

/** Holds, and charges at the end what was made until then, however it ends. */
export const createStream =
  <Tx>(open: () => BalanceParts<Tx>): LooseBalance<Tx>["stream"] =>
  async (options, work) => {
    const { reserve, pay, letGo, left } = open();
    const held = await reserve(options, { isAlone: true });

    if (held.status !== "held") {
      return held;
    }

    const { promise: done, resolve } = Promise.withResolvers<Charged>();

    const made = { used: 0 };

    const add = (units: number) => {
      checkUnits(units, "What was used");
      made.used += units;
    };

    const settle = async (): Promise<Charged> => {
      const { used } = made;

      if (used > 0) {
        return repeat(() => pay({ for: options.for, used }));
      }

      // Nothing was made, so nothing is paid, and it may be tried again.
      await repeat(() => letGo(options, held.turn));

      return {
        status: "charged",
        used: 0,
        lost: 0,
        warning: null,
        left: await left(),
      };
    };

    const read = async function* (): AsyncGenerator<unknown, void, undefined> {
      try {
        yield null;
        yield* work({ add });
      } finally {
        resolve(settle());
        // Nobody has to ask for `done`. Somebody waits for it here, so that it is no unhandled rejection when the store breaks. The reader hears of that.
        await done;
      }
    };

    const value = read();

    // Goes as far as the `null`, and the work has not begun there. Whoever closes the stream before they read it gets to `finally` too.
    await value.next();

    return { status: "open", value, done };
  };
