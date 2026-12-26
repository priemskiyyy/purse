import { assertSame } from "src/testing/assertSame";
import { together } from "src/testing/together";
import type { RegisterLaw } from "src/types/internal/RegisterLaw";
import type { Work } from "src/types/Work";

const HOUR = 3_600_000;

export const registerHoldLaws = <Tx>(law: RegisterLaw<Tx>) => {
  law(
    "a job that is tried again goes on with its hold",
    async ({ credits }) => {
      const hold: Work & { most: number } = { for: "run:1", most: 30 };

      assertSame(await credits.hold(hold), { status: "held", most: 30 });
      assertSame(await credits.hold(hold), { status: "held", most: 30 });
      assertSame(await credits.left(), 70);

      const { status } = await credits.hold({ ...hold, isAlone: true });

      assertSame(status, "running");
    },
    { units: 100 },
  );

  law(
    "asked again, it has more time and never less",
    async ({ credits, advance }) => {
      await credits.hold({ for: "run:1", most: 30, within: "10m" });
      await advance("8m");
      await credits.hold({ for: "run:1", most: 30, within: "10m" });
      await credits.hold({ for: "run:1", most: 30, within: "1m" });
      await advance("8m");
      assertSame(await credits.left(), 70);

      await advance("2m");
      assertSame(await credits.left(), 100);
    },
    { units: 100 },
  );

  law(
    "charged many times at once, it is charged once",
    async ({ credits }) => {
      await credits.hold({ for: "run:1", most: 30 });

      const all = await together(4, (index) =>
        credits.charge({ for: "run:1", used: 5 + index }),
      );

      const used = all.map(
        (charged) => charged.status === "charged" && charged.used,
      );

      const [first] = used;

      assertSame(
        used,
        used.map(() => first),
      );
      assertSame(await credits.left(), 100 - Number(first));
    },
    { units: 100 },
  );

  law(
    "a dead server gives its units back, and a charge that comes later still counts, as far as there is something",
    async ({ credits, advance }) => {
      await credits.hold({ for: "run:1", most: 8, within: "1h" });
      await advance("1h");

      const { left, held } = await credits.state();

      assertSame({ left, held }, { left: 10, held: 0 });

      await credits.hold({ for: "run:2", most: 7 });

      assertSame(await credits.charge({ for: "run:1", used: 5 }), {
        status: "charged",
        used: 3,
        lost: 2,
        left: 0,
        warning: null,
      });
    },
    { units: 10 },
  );

  law(
    "what was released is not charged",
    async ({ credits }) => {
      await credits.hold({ for: "run:1", most: 5 });

      assertSame(await credits.release({ for: "run:1" }), {
        status: "released",
      });
      assertSame(await credits.charge({ for: "run:1", used: 5 }), {
        status: "unknown",
      });
      assertSame(await credits.left(), 10);
    },
    { units: 10 },
  );

  law(
    "what was charged is not released, and what nobody held is unknown",
    async ({ credits }) => {
      await credits.hold({ for: "run:1", most: 5 });
      await credits.charge({ for: "run:1", used: 5 });

      assertSame(await credits.release({ for: "run:1" }), {
        status: "charged",
        used: 5,
      });
      assertSame(await credits.release({ for: "run:2" }), {
        status: "unknown",
      });
      assertSame(await credits.left(), 5);
    },
    { units: 10 },
  );

  law(
    "a server that was too slow does not let go of what another one holds by now",
    async ({ credits, advance }) => {
      const failSlowly = async () => {
        await advance("1h");
        // Another server has the same work now, and is still at it.
        await credits.hold({ for: "draft:1", most: 4, within: "1h" });

        throw new Error("too slow");
      };

      const [slow] = await Promise.allSettled([
        credits.spend({ for: "draft:1", cost: 4, within: "1h" }, failSlowly),
      ]);

      const { left, held } = await credits.state();

      assertSame([slow.status, left, held], ["rejected", 6, 4]);
    },
    { units: 10 },
  );

  law(
    "a refund comes once, and the work does not run again under that name",
    async ({ credits }) => {
      const spend = () =>
        credits.spend({ for: "draft:1", cost: 4 }, async () => 1);

      await spend();

      assertSame(await credits.refund({ for: "draft:1" }), {
        status: "refunded",
        units: 4,
        ended: 0,
      });
      assertSame(await credits.refund({ for: "draft:1" }), {
        status: "already",
      });
      assertSame(await credits.refund({ for: "draft:2" }), {
        status: "unknown",
      });
      assertSame(await credits.left(), 10);
      assertSame(await spend(), { status: "already", used: 4 });
    },
    { units: 10 },
  );

  law(
    "a grant that ended while it was held: the work may still use it, and the rest ends too",
    async ({ credits, advance, after }) => {
      await credits.give(10, { for: "gift:short", until: await after("1h") });
      await credits.hold({ for: "run:1", most: 10, within: "5h" });
      await advance("2h");

      assertSame(await credits.charge({ for: "run:1", used: 3 }), {
        status: "charged",
        used: 3,
        lost: 0,
        left: 0,
        warning: "empty",
      });
      assertSame(await credits.refund({ for: "run:1" }), {
        status: "refunded",
        units: 0,
        ended: 3,
      });
    },
  );

  law(
    "moments are kept to the millisecond",
    async ({ credits, now, advance, after }) => {
      await advance("789ms");

      const until = await after("1h");
      const before = await now();

      await credits.give(4, { for: "gift:1", until });
      await credits.hold({ for: "run:1", most: 1, within: "2h" });

      const end = await now();
      const { grants, holds } = await credits.state();
      const due = holds.at(0)?.until.getTime() ?? 0;
      const heldAt = due - 2 * HOUR;

      assertSame(grants.at(0)?.until, until);
      assertSame(
        [before.getTime() <= heldAt, heldAt <= end.getTime()],
        [true, true],
      );
    },
    { units: 10 },
  );
};
