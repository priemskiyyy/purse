import { assertSame } from "src/testing/assertSame";
import { assertThrows } from "src/testing/assertThrows";
import { countStatus } from "src/testing/countStatus";
import { together } from "src/testing/together";
import type { RegisterLaw } from "src/types/internal/RegisterLaw";

const breakDown = async () => {
  throw new Error("the model is down");
};

export const registerSpendLaws = <Tx>(law: RegisterLaw<Tx>) => {
  law(
    "the most is held, what was used is charged, and the rest goes back",
    async ({ credits }) => {
      const answer = await credits.spend(
        { for: "draft:1", most: 60 },
        async () => {
          const { left, held, holds } = await credits.state();

          return { used: 12, value: { left, held, work: holds.length } };
        },
      );

      assertSame(answer, {
        status: "done",
        used: 12,
        lost: 0,
        left: 88,
        warning: null,
        value: { left: 40, held: 60, work: 1 },
      });

      const { left, held, holds } = await credits.state();

      assertSame([left, held, holds], [88, 0, []]);
    },
    { units: 100 },
  );

  law(
    "a price that is known before",
    async ({ credits }) => {
      assertSame(
        await credits.spend({ for: "export:1", cost: 2 }, async () => "pdf"),
        {
          status: "done",
          value: "pdf",
          used: 2,
          lost: 0,
          left: 3,
          warning: null,
        },
      );
    },
    { units: 5 },
  );

  law(
    "too little: nothing runs, and nothing is held",
    async ({ credits }) => {
      let runs = 0;

      const answer = await credits.spend(
        { for: "draft:1", cost: 5 },
        async () => {
          runs += 1;
        },
      );

      assertSame(answer, { status: "short", left: 3, missing: 2 });
      assertSame([runs, await credits.left()], [0, 3]);
    },
    { units: 3 },
  );

  law(
    "work that breaks costs nothing, tells its own error, and may run again",
    async ({ credits }) => {
      await assertThrows(
        () => credits.spend({ for: "draft:1", cost: 4 }, breakDown),
        "the model is down",
      );

      const { left, held } = await credits.state();

      assertSame({ left, held }, { left: 10, held: 0 });

      const again = await credits.spend(
        { for: "draft:1", cost: 4 },
        async () => 1,
      );

      assertSame(again.status, "done");
    },
    { units: 10 },
  );

  law(
    "work that was paid never runs again",
    async ({ credits }) => {
      let runs = 0;

      const spend = () =>
        credits.spend({ for: "draft:1", cost: 4 }, async () => {
          runs += 1;
        });

      await spend();

      assertSame(await spend(), { status: "already", used: 4 });
      assertSame([runs, await credits.left()], [1, 6]);
    },
    { units: 10 },
  );

  law(
    "the same work ten times at once runs once",
    async ({ credits }) => {
      let runs = 0;

      const all = await together(10, () =>
        credits.spend({ for: "draft:1", cost: 4 }, async () => {
          runs += 1;
          // Long enough for all the others to ask.
          await new Promise((resolve) => {
            setTimeout(resolve, 50);
          });
        }),
      );

      assertSame([runs, countStatus(all, "done")], [1, 1]);
      assertSame(await credits.left(), 96);
    },
    { units: 100 },
  );

  law(
    "fifty at once for ten credits: ten get one",
    async ({ credits }) => {
      const all = await together(50, (index) =>
        credits.hold({ for: `run:${index}`, most: 1 }),
      );

      const { left, held } = await credits.state();

      assertSame([countStatus(all, "held"), left, held], [10, 0, 10]);
    },
    { units: 10 },
  );

  law(
    "used more than was held: the customer pays what was held",
    async ({ credits }) => {
      const answer = await credits.spend(
        { for: "draft:1", most: 10 },
        async () => ({ used: 14, value: null }),
      );

      assertSame(answer, {
        status: "done",
        value: null,
        used: 10,
        lost: 4,
        left: 90,
        warning: null,
      });
    },
    { units: 100 },
  );

  law(
    "low and empty are said once, by the charge that gets there",
    async ({ credits }) => {
      const warnings: unknown[] = [];

      for (const [index, cost] of [4, 1, 1, 3, 1].entries()) {
        const answer = await credits.spend(
          { for: `draft:${index}`, cost },
          async () => 1,
        );

        warnings.push(answer.status === "done" && answer.warning);
      }

      assertSame(warnings, [null, "low", null, null, "empty"]);
    },
    { units: 10, unit: { low: 5 } },
  );

  law(
    "a charge that is told again warns nobody again",
    async ({ credits }) => {
      await credits.hold({ for: "run:1", most: 10 });

      const first = await credits.charge({ for: "run:1", used: 10 });
      const second = await credits.charge({ for: "run:1", used: 10 });
      const charged = { status: "charged", used: 10, lost: 0, left: 0 };

      assertSame(first, { ...charged, warning: "empty" });
      assertSame(second, { ...charged, warning: null });
    },
    { units: 10 },
  );
};
