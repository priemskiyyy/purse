import { assertSame } from "src/testing/assertSame";
import { createPick } from "src/testing/createPick";
import { together } from "src/testing/together";
import type { Cap } from "src/types/Cap";
import type { LawKit } from "src/types/internal/LawKit";
import type { RegisterLaw } from "src/types/internal/RegisterLaw";
import type { Name } from "src/types/Name";
import { monthly } from "src/utils/monthly";

const LIVES = 15;

const HANDS = 6;

const cap: Cap = { name: "member:bob", units: 30, every: "month" };

/** One thing that may happen, chosen by chance. */
const doSomething = <Tx>(
  { credits }: LawKit<Tx>,
  pick: ReturnType<typeof createPick>,
  end: Date,
) => {
  const work: Name = `run:${pick(6)}`;
  const gift: Name = `gift:${pick(9)}`;
  const units = pick(35);
  const until = pick(2) === 0 ? null : end;

  const acts = [
    () => credits.give(units, { for: gift, until }),
    () => credits.hold({ for: work, most: units, within: "15h" }),
    () => credits.hold({ for: work, most: units, within: "15h", cap }),
    () => credits.charge({ for: work, used: units }),
    () => credits.release({ for: work }),
    () => credits.refund({ for: work }),
    () => credits.take({ for: gift }),
    () => credits.left(),
  ];

  return acts[pick(acts.length)]?.();
};

export const registerHistoryLaws = <Tx>(law: RegisterLaw<Tx>) => {
  for (let seed = 1; seed <= LIVES; seed += 1) {
    const isPlanned = seed % 2 === 0;

    law(
      `random life ${seed}, with ${HANDS} hands at once: the books stay right`,
      async (kit) => {
        const pick = createPick(seed);

        for (let round = 0; round < 6; round += 1) {
          const end = await kit.after("20h");

          await together(HANDS, async () => doSomething(kit, pick, end));

          if (pick(3) === 0) {
            await kit.advance("7h");
          }

          const { left, held } = await kit.credits.state();

          assertSame([Number(left) >= 0, held >= 0], [true, true]);
        }

        assertSame(await kit.purse.check(), []);
      },
      { unit: isPlanned ? { allow: monthly(30), low: 5 } : {} },
    );
  }
};
