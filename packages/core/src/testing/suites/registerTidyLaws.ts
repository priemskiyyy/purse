import { assertSame } from "src/testing/assertSame";
import { assertThrows } from "src/testing/assertThrows";
import type { RegisterLaw } from "src/types/internal/RegisterLaw";
import type { Name } from "src/types/Name";

const work = async () => 1;

export const registerTidyLaws = <Tx>(law: RegisterLaw<Tx>) => {
  law(
    "an old name is known until it is tidied away, and nothing open is lost",
    async ({ purse, credits, advance }) => {
      await credits.spend({ for: "draft:1", cost: 2 }, work);
      await credits.hold({ for: "run:1", most: 3, within: "100d" });
      await assertThrows(() => purse.tidy("34d"), "35 days");
      await advance("40d");
      await purse.tidy("35d");

      const { left, held } = await credits.state();

      assertSame({ left, held }, { left: 5, held: 3 });

      const { status } = await credits.charge({ for: "run:1", used: 3 });

      assertSame(status, "charged");

      // It is gone, so it runs again. That is why this is not done early.
      const again = await credits.spend({ for: "draft:1", cost: 2 }, work);

      assertSame(again.status, "done");

      // A purchase has no end, so it stays known for ever.
      assertSame(await credits.give(10, { for: "gift:start", until: null }), {
        status: "already",
      });
      assertSame(await purse.check(), []);
    },
    { units: 10 },
  );

  law(
    "a purchase that is used up stays known, because a shop may tell it again",
    async ({ purse, credits, advance }) => {
      await credits.spend({ for: "draft:1", cost: 10 }, work);
      await advance("40d");
      await purse.tidy("35d");

      assertSame(await credits.give(10, { for: "gift:start", until: null }), {
        status: "already",
      });
      assertSame(await credits.left(), 0);
    },
    { units: 10 },
  );

  law(
    "a refund of work that cost nothing takes back nothing, also when its name was forgotten once",
    async ({ purse, credits, advance }) => {
      await credits.spend({ for: "draft:1", cost: 5 }, work);
      await advance("40d");
      await purse.tidy("35d");
      await credits.spend({ for: "draft:1", cost: 0 }, work);
      await credits.refund({ for: "draft:1" });

      const used = await credits.used({ last: "90d" });

      assertSame(
        used.map(({ units }) => units),
        [5],
      );
    },
    { units: 10 },
  );

  law(
    "what is a day too young is not tidied away",
    async ({ purse, credits, advance, after }) => {
      const gift: Name = "gift:short";

      await credits.give(2, { for: gift, until: await after("1h") });
      await credits.spend({ for: "draft:1", cost: 2 }, work);
      await advance("34d");
      await purse.tidy("35d");

      const { status } = await credits.spend({ for: "draft:1", cost: 2 }, work);

      assertSame(status, "already");
      assertSame(await credits.give(2, { for: gift, until: null }), {
        status: "already",
      });
    },
    { units: 10 },
  );

  law(
    "work that was held long ago and paid just now is not old",
    async ({ purse, credits, advance }) => {
      await credits.hold({ for: "run:1", most: 3, within: "100d" });
      await advance("40d");
      await credits.charge({ for: "run:1", used: 3 });
      await purse.tidy("35d");

      // The job did not hear the answer, and comes again.
      assertSame(await credits.hold({ for: "run:1", most: 3 }), {
        status: "already",
        used: 3,
      });
    },
    { units: 10 },
  );

  law(
    "a grant that ended and is empty is tidied away, and the books still add up",
    async ({ purse, credits, advance, after }) => {
      await credits.give(4, { for: "gift:short", until: await after("1h") });
      await credits.hold({ for: "run:1", most: 4, within: "100d" });
      await advance("40d");
      await purse.tidy("35d");
      await credits.release({ for: "run:1" });

      assertSame(await credits.left(), 10);
      assertSame(await purse.check(), []);

      await advance("40d");
      await credits.spend({ for: "draft:1", cost: 1 }, work);
      await purse.tidy("35d");

      assertSame(await credits.left(), 9);
      assertSame(await purse.check(), []);
    },
    { units: 10 },
  );

  law(
    "tidying says how many it forgot, and forgets no units that nobody spent",
    async ({ purse, credits, advance, after }) => {
      const until = await after("1h");

      await credits.give(2, { for: "gift:used", until });
      await credits.give(4, { for: "gift:unused", until });
      await credits.spend({ for: "draft:1", cost: 6 }, work);
      await credits.refund({ for: "draft:1" });
      await credits.spend({ for: "draft:2", cost: 2 }, work);
      await advance("40d");

      // Two pieces of work, and what is used up. There may be more of somebody else.
      assertSame((await purse.tidy("35d")) >= 3, true);
      assertSame(await purse.check(), []);

      // The next change writes into the log that these ended.
      await credits.spend({ for: "draft:3", cost: 1 }, work);
      assertSame(await purse.check(), []);
      assertSame((await purse.tidy("35d")) >= 1, true);

      const names: Name[] = ["gift:used", "gift:unused"];

      for (const name of names) {
        const { status } = await credits.give(1, { for: name, until: null });

        assertSame([name, status], [name, "given"]);
      }

      assertSame(await credits.left(), 11);
      assertSame(await purse.check(), []);
    },
    { units: 10 },
  );
};
