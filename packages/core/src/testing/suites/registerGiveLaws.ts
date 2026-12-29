import { assertSame } from "src/testing/assertSame";
import { countStatus } from "src/testing/countStatus";
import { together } from "src/testing/together";
import type { RegisterLaw } from "src/types/internal/RegisterLaw";
import type { Name } from "src/types/Name";
import type { Place } from "src/types/Place";

export const registerGiveLaws = <Tx>(law: RegisterLaw<Tx>) => {
  law("a purchase is given once, also when it is told at once", async (kit) => {
    const { credits } = kit;

    const all = await together(8, () =>
      credits.give(100, { for: "purchase:1", until: null }),
    );

    assertSame(countStatus(all, "given"), 1);
    assertSame(await credits.left(), 100);
  });

  law(
    "a purchase that is all spent, and told again by the shop, is not given again",
    async ({ credits }) => {
      await credits.spend({ for: "draft:1", cost: 10 }, async () => 1);
      await credits.give(1, { for: "gift:other", until: null });

      const again = await credits.give(10, { for: "gift:start", until: null });

      assertSame(again, { status: "already" });
      assertSame(await credits.left(), 1);
      assertSame(await credits.take({ for: "gift:start" }), {
        status: "taken",
        units: 0,
        missing: 10,
      });
    },
    { units: 10 },
  );

  law(
    "an end is the same as a date and as its milliseconds",
    async ({ credits, after }) => {
      const end = await after("1d");

      await credits.give(1, { for: "gift:date", until: end });
      await credits.give(1, { for: "gift:number", until: end.getTime() + 0.5 });

      const { grants } = await credits.state();

      assertSame(
        grants.map(({ until }) => until),
        [end, end],
      );
    },
  );

  law(
    "two owners, and two units, know nothing of each other",
    async ({ purse, id, credits, other }) => {
      const team = purse.for({ type: "team", id });

      await other.give(7, { for: "gift:start", until: null });
      await team.credits.give(9, { for: "gift:start", until: null });

      assertSame(await credits.left(), 5);
      assertSame(await other.left(), 7);
      assertSame(await team.credits.left(), 9);
    },
    { units: 5 },
  );

  law("what ends, ends by the clock of the store", async (kit) => {
    const { credits, advance, after } = kit;

    await credits.give(10, { for: "gift:1", until: await after("1h") });
    await advance("59m");
    assertSame(await credits.left(), 10);

    await advance("1m");
    assertSame(await credits.left(), 0);
  });

  law("what ended before it was given is worth nothing", async (kit) => {
    const { credits, advance, after, purse } = kit;
    const until = await after("1h");

    await advance("2h");

    assertSame(await credits.give(10, { for: "gift:1", until }), {
      status: "given",
      left: 0,
    });
    assertSame(await purse.check(), []);
  });

  law(
    "a purchase that was paid back takes what is left, once, and what was held of it does not come back",
    async ({ credits }) => {
      await credits.hold({ for: "run:1", most: 30 });
      await credits.spend({ for: "run:2", cost: 10 }, async () => 1);

      assertSame(await credits.take({ for: "gift:start" }), {
        status: "taken",
        units: 60,
        missing: 40,
      });
      assertSame(await credits.take({ for: "gift:start" }), {
        status: "already",
      });
      assertSame(await credits.take({ for: "gift:unknown" }), {
        status: "unknown",
      });

      await credits.release({ for: "run:1" });
      assertSame(await credits.left(), 0);
    },
    { units: 100 },
  );

  law(
    "of two that end together, the older one is spent first",
    async ({ credits, after }) => {
      const until = await after("1h");

      await credits.give(5, { for: "gift:b", until });
      await credits.give(5, { for: "gift:a", until });
      await credits.spend({ for: "draft:1", cost: 7 }, async () => 1);

      const { grants } = await credits.state();

      assertSame(
        grants.map(({ for: name, left }) => [name, left]),
        [["gift:a", 3]],
      );
    },
  );

  law(
    "what ends first is spent first, and comes back to where it was",
    async ({ credits, advance, after }) => {
      await credits.give(10, { for: "gift:short", until: await after("1h") });
      await credits.hold({ for: "run:1", most: 30, within: "2h" });
      await credits.charge({ for: "run:1", used: 4 });

      const { grants } = await credits.state();

      assertSame(
        grants.map(({ for: name, left }) => [name, left]),
        [
          ["gift:short", 6],
          ["gift:start", 50],
        ],
      );

      await advance("1h");
      assertSame(await credits.left(), 50);
    },
    { units: 50 },
  );

  law(
    "what is given has a higher number than all before, also than what is used up",
    async ({ store, id, credits }) => {
      const place: Place = { owner: { type: "user", id }, unit: "credits" };
      const names: Name[] = ["gift:d", "gift:c", "gift:b", "gift:a"];

      for (const name of names) {
        await credits.give(2, { for: name, until: null });
      }

      const count = () =>
        store.look(
          place,
          () => ({ grants: names, holds: [], cap: null }),
          ({ account: { grants, order } }) => ({
            numbers: names.map(
              (name) => grants.find((grant) => grant.for === name)?.order,
            ),
            order,
          }),
        );

      // Two with the same number look right until the database puts their rows into another order.
      const numbers = { numbers: [1, 2, 3, 4], order: 4 };

      assertSame(await count(), numbers);
      await credits.spend({ for: "draft:1", cost: 8 }, async () => null);
      assertSame(await count(), numbers);
    },
  );
};
