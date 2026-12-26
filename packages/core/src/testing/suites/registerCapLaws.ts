import { assertSame } from "src/testing/assertSame";
import { countStatus } from "src/testing/countStatus";
import { together } from "src/testing/together";
import type { Cap } from "src/types/Cap";
import type { RegisterLaw } from "src/types/internal/RegisterLaw";
import type { Place } from "src/types/Place";

const cap: Cap = { name: "member:bob", units: 10, every: "month" };

const work = async () => 1;

export const registerCapLaws = <Tx>(law: RegisterLaw<Tx>) => {
  law(
    "one member gets so many of the units of a team, and what is held counts too",
    async ({ credits }) => {
      await credits.spend({ for: "draft:1", cost: 6, cap }, work);
      await credits.hold({ for: "run:1", most: 3, cap });

      assertSame(await credits.spend({ for: "draft:2", cost: 2, cap }, work), {
        status: "over",
        left: 1,
      });

      const eve = { ...cap, name: "member:eve" };

      const other = await credits.spend(
        { for: "draft:2", cost: 2, cap: eve },
        work,
      );

      assertSame(other.status, "done");

      await credits.release({ for: "run:1" });

      const again = await credits.spend({ for: "draft:3", cost: 4, cap }, work);

      assertSame(again.status, "done");
    },
    { units: 100 },
  );

  law(
    "what was used less, or refunded, is there for the cap again",
    async ({ credits }) => {
      await credits.spend({ for: "draft:1", most: 10, cap }, async () => ({
        used: 4,
        value: 1,
      }));
      await credits.spend({ for: "draft:2", cost: 6, cap }, work);
      await credits.refund({ for: "draft:2" });

      assertSame(await credits.spend({ for: "draft:3", cost: 7, cap }, work), {
        status: "over",
        left: 6,
      });
    },
    { units: 100 },
  );

  law(
    "a cap never lets one too many through at once",
    async ({ credits }) => {
      const all = await together(20, (index) =>
        credits.hold({ for: `run:${index}`, most: 3, cap }),
      );

      assertSame(countStatus(all, "held"), 3);
    },
    { units: 100 },
  );

  law(
    "a server that died does not use up a cap, not even for the first who asks after it",
    async ({ credits, advance }) => {
      await credits.hold({ for: "run:1", most: 10, cap, within: "1m" });
      await advance("1m");

      const { status } = await credits.spend(
        { for: "draft:1", cost: 10, cap },
        work,
      );

      assertSame(status, "done");
    },
    { units: 100 },
  );

  law(
    "a cap begins again with its month",
    async ({ credits, advance }) => {
      await credits.spend({ for: "draft:1", cost: 10, cap }, work);
      await advance("31d");

      const { status } = await credits.spend(
        { for: "draft:2", cost: 10, cap },
        work,
      );

      assertSame(status, "done");
    },
    { units: 100 },
  );

  law(
    "a cap counts from the first millisecond of its period on",
    async ({ store, id, credits }) => {
      const place: Place = { owner: { type: "user", id }, unit: "credits" };

      await credits.spend({ for: "draft:1", cost: 4, cap }, work);

      const at = await store.look(
        place,
        () => ({ grants: [], holds: ["draft:1"], cap: null }),
        ({ account }) => account.holds.at(0)?.at ?? 0,
      );

      const count = (since: number) =>
        store.look(
          place,
          () => ({ grants: [], holds: [], cap: { name: cap.name, since } }),
          ({ capped }) => capped,
        );

      assertSame([await count(at), await count(at + 1)], [4, 0]);
    },
    { units: 10 },
  );
};
