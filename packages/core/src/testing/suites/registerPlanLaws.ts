import { assertSame } from "src/testing/assertSame";
import { assertThrows } from "src/testing/assertThrows";
import { together } from "src/testing/together";
import type { Allowance } from "src/types/Allowance";
import type { LawKit } from "src/types/internal/LawKit";
import type { RegisterLaw } from "src/types/internal/RegisterLaw";
import { daily } from "src/utils/daily";
import { monthly } from "src/utils/monthly";
import { Purse } from "src/utils/Purse";

/** Another purse over the same balance, with a plan that the law can change. */
const openWith = <Tx>(
  { store, id }: LawKit<Tx>,
  allow: () => Allowance | null | Promise<Allowance | null>,
) => {
  const purse = new Purse({
    owners: ["user"],
    units: { credits: { allow } },
    store,
  });

  return purse.for({ type: "user", id }).credits;
};

const work = async () => 1;

export const registerPlanLaws = <Tx>(law: RegisterLaw<Tx>) => {
  law(
    "what a plan gives is there without a job, once, also when many look at once",
    async ({ credits }) => {
      assertSame(
        await together(8, () => credits.left()),
        Array.from({ length: 8 }, () => 20),
      );

      await together(5, (index) =>
        credits.spend({ for: `draft:${index}`, cost: 4 }, work),
      );
      // It is used up now, and must not be given again for that.
      await credits.give(5, { for: "purchase:1", until: null });

      assertSame(await credits.left(), 5);
    },
    { unit: { allow: monthly(20) } },
  );

  law(
    "it comes again in the next month, and what was left does not add up",
    async ({ credits, advance }) => {
      await credits.spend({ for: "draft:1", cost: 5 }, work);
      assertSame(await credits.left(), 15);

      await advance("31d");
      assertSame(await credits.left(), 20);
    },
    { unit: { allow: monthly(20) } },
  );

  law(
    "a daily allowance comes each day",
    async ({ credits, advance }) => {
      await credits.spend({ for: "export:1", cost: 3 }, work);
      assertSame(await credits.left(), 0);

      await advance("1d");
      assertSame(await credits.left(), 3);
    },
    { unit: { allow: daily(3) } },
  );

  law(
    "a better plan adds the difference at once, and a worse one waits for the end",
    async (kit) => {
      const plan = { units: 20 };
      const credits = openWith(kit, () => monthly(plan.units));

      await credits.spend({ for: "draft:1", cost: 15 }, work);
      plan.units = 1_000;
      assertSame(await credits.left(), 985);

      await credits.spend({ for: "draft:2", cost: 5 }, work);
      plan.units = 20;
      assertSame(await credits.left(), 980);
    },
  );

  law("a plan with an end of its own", async (kit) => {
    const plan: { now: Allowance } = { now: monthly(20) };
    const credits = openWith(kit, () => plan.now);

    await credits.spend({ for: "draft:1", cost: 20 }, work);
    plan.now = { units: 100, until: await kit.after("40d") };
    assertSame(await credits.left(), 100);

    await kit.advance("40d");
    assertSame(await credits.left(), 0);

    // It is over, so it gives nothing, and the log says nothing about that.
    const before = await credits.log({ limit: 50 });

    await credits.release({ for: "draft:2" });
    assertSame(await credits.log({ limit: 50 }), before);

    plan.now = monthly(20);
    assertSame(await credits.left(), 20);
  });

  law(
    "an end that moves with every question gives nothing twice",
    async (kit) => {
      const credits = openWith(kit, async () => ({
        units: 20,
        until: await kit.after("30d"),
      }));

      for (let day = 0; day < 20; day += 1) {
        await credits.spend({ for: `draft:${day}`, cost: 1 }, work);
        await kit.advance("1d");
      }

      assertSame(await credits.left(), 0);

      await kit.advance("12d");
      assertSame(await credits.left(), 20);
    },
  );

  law(
    "a plan that ends sooner begins at once, also when the one before it is used up",
    async (kit) => {
      const trial = { units: 100, until: await kit.after("70d") };
      const plan: { now: Allowance } = { now: trial };
      const credits = openWith(kit, () => plan.now);

      await credits.spend({ for: "draft:1", cost: 100 }, work);
      plan.now = monthly(100);
      assertSame(await credits.left(), 100);

      await credits.spend({ for: "draft:2", cost: 100 }, work);
      assertSame(await credits.left(), 0);

      // Whoever goes back has had both by now.
      plan.now = trial;
      assertSame(await credits.left(), 0);
      plan.now = monthly(100);
      assertSame(await credits.left(), 0);

      await kit.advance("31d");
      assertSame(await credits.left(), 100);
      assertSame(await kit.purse.check(), []);
    },
  );

  law(
    "an end that two clocks tell differently gives nothing twice",
    async (kit) => {
      // The one that is ahead is asked first, so the other one tells an end that comes sooner.
      const clocks = [await kit.after("708h"), await kit.after("30d")];
      const plan = { asked: 0 };

      const credits = openWith(kit, () => {
        plan.asked += 1;

        return { units: 20, until: clocks[plan.asked % 2] ?? new Date(0) };
      });

      await credits.spend({ for: "draft:1", cost: 20 }, work);

      for (let time = 0; time < 4; time += 1) {
        assertSame(await credits.left(), 0);
      }

      assertSame(
        await credits
          .hold({ for: "draft:2", most: 1 })
          .then(({ status }) => status),
        "short",
      );
    },
  );

  law(
    "without a limit nothing is short and all is counted, and after it the rest is as before",
    async (kit) => {
      const plan: { now: Allowance } = { now: monthly("unlimited") };
      const credits = openWith(kit, () => plan.now);

      assertSame(await credits.spend({ for: "draft:1", cost: 500 }, work), {
        status: "done",
        value: 1,
        used: 500,
        lost: 0,
        left: "unlimited",
        warning: null,
      });

      await credits.hold({ for: "run:1", most: 50 });
      plan.now = monthly(0);

      assertSame(await credits.charge({ for: "run:1", used: 9 }), {
        status: "charged",
        used: 9,
        lost: 0,
        left: 5,
        warning: null,
      });

      const [newest] = await credits.log({ limit: 1 });

      assertSame(
        [newest?.kind, newest?.for, newest?.units],
        ["charge", "run:1", 9],
      );
      assertSame(await kit.purse.check(), []);
    },
    { units: 5 },
  );

  law(
    "a plan without a limit ends when it says so",
    async (kit) => {
      const until = await kit.after("1d");
      const credits = openWith(kit, () => ({ units: "unlimited", until }));

      assertSame(await credits.left(), "unlimited");
      await credits.spend({ for: "draft:1", cost: 50 }, work);
      await kit.advance("1d");

      assertSame(await credits.left(), 5);

      const { status } = await credits.hold({ for: "draft:2", most: 6 });

      assertSame(status, "short");
      assertSame(await kit.purse.check(), []);
    },
    { units: 5 },
  );

  law(
    "work that began without a limit stays free, also when it is charged too late",
    async (kit) => {
      const plan: { now: Allowance | null } = { now: monthly("unlimited") };
      const credits = openWith(kit, () => plan.now);

      await credits.hold({ for: "run:1", most: 4, within: "1h" });
      plan.now = null;
      await kit.advance("2h");

      assertSame(await credits.left(), 5);
      assertSame(await credits.charge({ for: "run:1", used: 4 }), {
        status: "charged",
        used: 4,
        lost: 0,
        left: 5,
        warning: null,
      });
      assertSame(await kit.purse.check(), []);
    },
    { units: 5 },
  );

  law(
    "a balance is never so large that the next month does not fit",
    async (kit) => {
      const largest = 2 ** 50;
      const plan: { now: Allowance | null } = { now: null };
      const credits = openWith(kit, () => plan.now);

      const gifts = ["1", "2", "3", "4", "5", "6", "7", "8", "9"].map(
        (gift) => () =>
          credits.give(largest, { for: `gift:${gift}`, until: null }),
      );

      const refused: string[] = [];

      for (const give of gifts) {
        const [gift] = await Promise.allSettled([give()]);

        refused.push(gift.status);
      }

      assertSame(refused.at(0), "fulfilled");
      assertSame(refused.at(-1), "rejected");

      plan.now = monthly(largest);
      await credits.spend({ for: "draft:1", cost: 1 }, work);
      assertSame(await kit.purse.check(), []);
    },
  );

  law(
    "a plan that gives nothing new leaves what is there",
    async (kit) => {
      const credits = openWith(kit, () => null);

      assertSame(await credits.left(), 3);
    },
    { units: 3 },
  );

  law("a plan that nobody could read is an error, and no zero", async (kit) => {
    const credits = openWith(kit, async () => {
      throw new Error("the shop is down");
    });

    await assertThrows(() => credits.left(), "the shop is down");
  });
};
