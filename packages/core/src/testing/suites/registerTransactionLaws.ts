import { assertSame } from "src/testing/assertSame";
import { assertThrows } from "src/testing/assertThrows";
import { expectSoon } from "src/testing/expectSoon";
import { pause } from "src/testing/pause";
import { together } from "src/testing/together";
import type { RegisterLaw } from "src/types/internal/RegisterLaw";

const HINT =
  "Does the store ask with the `tx` that it gets? Otherwise it waits for a transaction that waits for it.";

/** For a store that can be part of a transaction of the app. */
export const registerTransactionLaws = <Tx>(law: RegisterLaw<Tx>) => {
  law(
    "in a transaction of yours, a change is saved with it",
    async ({ credits, transaction }) => {
      if (transaction === null) {
        return;
      }

      await credits.hold({ for: "run:1", most: 5 });
      await expectSoon(
        transaction(async (tx) => {
          await credits.charge({ for: "run:1", used: 3, tx });
          await credits.give(2, { for: "gift:1", until: null, tx });
        }),
        HINT,
      );

      assertSame(await credits.left(), 9);
    },
    { units: 10 },
  );

  law(
    "rolled back, it never happened, and may be tried again",
    async ({ credits, transaction, purse }) => {
      if (transaction === null) {
        return;
      }

      await credits.hold({ for: "run:1", most: 5 });
      await assertThrows(
        () =>
          expectSoon(
            transaction(async (tx) => {
              await credits.charge({ for: "run:1", used: 3, tx });
              await credits.give(2, { for: "gift:1", until: null, tx });
              await credits.take({ for: "gift:start", tx });
              await credits.hold({ for: "run:2", most: 1, tx });

              throw new Error("the row was not saved");
            }),
            HINT,
          ),
        "the row was not saved",
      );

      const { left, held } = await credits.state();

      assertSame({ left, held }, { left: 5, held: 5 });
      assertSame(await purse.check(), []);

      const { status } = await credits.charge({ for: "run:1", used: 3 });

      assertSame(status, "charged");
      assertSame(await credits.left(), 7);
    },
    { units: 10 },
  );

  law(
    "of transactions at once, one waits for the other and sees what it did",
    async ({ credits, transaction }) => {
      if (transaction === null) {
        return;
      }

      const said: string[] = [];

      await expectSoon(
        together(3, (index) =>
          transaction(async (tx) => {
            const { status } = await credits.hold({
              for: `run:${index}`,
              most: 4,
              tx,
            });

            await pause();
            said.push(status);
          }),
        ),
        HINT,
      );

      assertSame(said.toSorted(), ["held", "held", "short"]);

      const { left, held } = await credits.state();

      assertSame({ left, held }, { left: 2, held: 8 });
    },
    { units: 10 },
  );
};
