import { assertSame } from "src/testing/assertSame";
import type { LawOwner } from "src/types/internal/LawOwner";
import type { RegisterLaw } from "src/types/internal/RegisterLaw";
import type { LogEntry } from "src/types/LogEntry";
import type { Name } from "src/types/Name";
import type { Owner } from "src/types/Owner";
import type { Place } from "src/types/Place";
import { monthly } from "src/utils/monthly";

const print = (lines: LogEntry[]) =>
  lines.map(({ kind, for: name, units }) => `${kind} ${name} ${units}`);

const work = async () => 1;

export const registerBookLaws = <Tx>(law: RegisterLaw<Tx>) => {
  law(
    "the log says everything, the newest first, page by page",
    async ({ credits }) => {
      await credits.hold({ for: "draft:1", most: 5 });
      await credits.charge({ for: "draft:1", used: 2 });
      await credits.refund({ for: "draft:1" });

      const first = await credits.log({ limit: 3 });

      assertSame(print(first), [
        "refund draft:1 2",
        "charge draft:1 2",
        "hold draft:1 5",
      ]);

      const { id = "" } = first.at(-1) ?? {};

      assertSame(print(await credits.log({ before: id })), [
        "give gift:start 10",
      ]);
    },
    { units: 10 },
  );

  law(
    "what time did is in the log too, before what came after it",
    async ({ credits, advance, after }) => {
      await credits.give(4, { for: "gift:short", until: await after("1h") });
      await credits.hold({ for: "run:1", most: 5, within: "2h" });
      await advance("3h");
      await credits.spend({ for: "draft:1", cost: 1 }, work);

      assertSame(print(await credits.log({ limit: 4 })), [
        "charge draft:1 1",
        "hold draft:1 1",
        "end gift:short 4",
        "late run:1 5",
      ]);
    },
    { units: 10 },
  );

  law(
    "what was used by day and by kind, without what was refunded",
    async ({ credits, advance }) => {
      const spend = async (name: Name, cost: number) => {
        await credits.spend({ for: name, cost }, work);
      };

      await spend("draft:1", 2);
      await spend("draft:2", 3);
      await spend("export:1", 1);
      await spend("draft:9", 4);
      await advance("1d");
      await spend("draft:3", 7);
      // A day later, and it is still the use of the day before that never was.
      await credits.refund({ for: "draft:9" });

      const used = await credits.used({ last: "7d" });

      assertSame(
        used.map(({ kind, units }) => [kind, units]),
        [
          ["draft", 5],
          ["export", 1],
          ["draft", 7],
        ],
      );
      assertSame(new Set(used.map(({ day }) => day)).size, 2);

      await advance("2d");
      assertSame(await credits.used({ last: "1d" }), []);
    },
    { units: 100 },
  );

  law(
    "looking writes nothing",
    async ({ purse, credits }) => {
      await credits.left();
      await credits.state();

      assertSame(await credits.log(), []);
      assertSame(await purse.check(), []);
    },
    { unit: { allow: monthly(20) } },
  );

  law(
    "the day of what was used is the one in UTC, and its kind ends at the first colon",
    async ({ credits, advance }) => {
      // Six hours apart, so another time zone is a day ahead or behind at least once.
      for (const id of ["1", "2", "3", "4"]) {
        await credits.spend({ for: `draft:${id}:again`, cost: 1 }, work);
        await advance("6h");
      }

      const log = await credits.log({ limit: 8 });

      const days = log.flatMap(({ kind, at }) => {
        if (kind !== "charge") {
          return [];
        }

        return [at.toISOString().slice(0, "2027-01-10".length)];
      });

      const used = await credits.used({ last: "7d" });

      assertSame(
        used.map(({ day, kind, units }) => ({ day, kind, units })),
        Array.from(new Set(days))
          .toSorted()
          .map((day) => ({
            day,
            kind: "draft",
            units: days.filter((other) => other === day).length,
          })),
      );
    },
    { units: 10 },
  );

  law("somebody who writes behind the back of Purse is seen", async (kit) => {
    const { purse, store, id } = kit;
    const place: Place = { owner: { type: "user", id }, unit: "credits" };

    // The log says that 5 are there, and nobody has them.
    await store.change(
      place,
      () => ({ grants: [], holds: [], cap: null }),
      () => ({
        account: { grants: [], holds: [], order: 0 },
        entries: [{ kind: "give", for: "gift:1", units: 5, change: 5 }],
        answer: null,
      }),
      null,
    );

    const wrong = await purse.check();

    // Whoever comes after this law finds the books as they were.
    await purse.forget({ type: "user", id });

    assertSame(wrong, [{ ...place, log: 5, there: 0 }]);
    assertSame(await purse.check(), []);
  });

  law(
    "forgetting somebody leaves nothing, and touches nobody else",
    async ({ purse, id, credits, other }) => {
      const others: Owner<LawOwner>[] = [
        { type: "team", id },
        { type: "user", id: `${id}:1` },
        { type: "user", id: id.slice(1) },
        { type: "user", id: id.toUpperCase() },
        // For `like`, this is the same text.
        { type: "user", id: id.replace("ada", "_da") },
      ];

      for (const owner of others) {
        const balance = purse.for(owner);

        assertSame(await balance.credits.left(), 0);
        await balance.credits.give(3, { for: "gift:start", until: null });
      }

      await other.give(1, { for: "gift:start", until: null });
      await purse.forget({ type: "user", id: id.replace("ada", "_da") });
      await purse.forget({ type: "user", id });

      assertSame(await credits.left(), 0);
      assertSame(await other.left(), 0);
      assertSame(await credits.log(), []);

      const left = await Promise.all(
        others.map((owner) => purse.for(owner).credits.left()),
      );

      assertSame(left, [3, 3, 3, 3, 0]);
    },
    { units: 10 },
  );
};
