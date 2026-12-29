import { assertSame } from "src/testing/assertSame";
import { assertThrows } from "src/testing/assertThrows";
import type { RegisterLaw } from "src/types/internal/RegisterLaw";
import type { Name } from "src/types/Name";

const nothing = { id: undefined, day: null, count: Number.NaN };

/** The compiler takes all of them. */
const NAMES: Name[] = [
  "draft:",
  "draft: ",
  "draft:\n\t",
  ":1",
  `draft:${nothing.id}`,
  `draft:${nothing.day}`,
  `draft:${nothing.count}`,
  `draft:${nothing.id}:7`,
  "allow:2027-02-01T00:00:00.000Z",
  "draft:\0",
  "draft:\uD83D",
  `draft:${"x".repeat(500)}`,
];

export const registerInputLaws = <Tx>(law: RegisterLaw<Tx>) => {
  law(
    "names that say nothing are refused before anything happens",
    async ({ credits }) => {
      for (const name of NAMES) {
        await assertThrows(() => credits.release({ for: name }), "Purse:");
        await assertThrows(
          () => credits.hold({ for: name, most: 1 }),
          "Purse:",
        );
        await assertThrows(
          () => credits.give(1, { for: name, until: null }),
          "Purse:",
        );
      }

      const log = await credits.log();

      assertSame(log.length, 1);
    },
    { units: 100 },
  );

  law(
    "a name may have anything else in it",
    async ({ credits }) => {
      const names: Name[] = [
        "draft:a:b:c",
        "draft:Ä 'x' \"y\" \\ %_ \u{1f642} \n",
        "undefined-things:1",
        "draft:nullable",
      ];

      for (const name of names) {
        await credits.spend({ for: name, cost: 1 }, async () => 1);
      }

      const again = await Promise.all(
        names.map((name) =>
          credits.spend({ for: name, cost: 1 }, async () => 1),
        ),
      );

      assertSame(
        again.map(({ status }) => status),
        names.map(() => "already"),
      );

      const [newest] = await credits.log({ limit: 1 });

      assertSame(newest?.for, names.at(-1));
    },
    { units: 10 },
  );

  law(
    "names that only look alike are different ones",
    async ({ credits }) => {
      // The last two are the same letter for whoever reads it, written in two ways.
      const names: Name[] = [
        "draft:ab",
        "draft:aB",
        "draft:ab ",
        "draft:äb",
        "draft:a\u0308b",
      ];

      for (const name of names) {
        const given = await credits.give(1, { for: name, until: null });

        const spent = await credits.spend(
          { for: name, cost: 1 },
          async () => 1,
        );

        assertSame([name, given.status, spent.status], [name, "given", "done"]);
      }

      // The second one may have taken the place of the first.
      for (const name of names) {
        const given = await credits.give(1, { for: name, until: null });

        const spent = await credits.spend(
          { for: name, cost: 1 },
          async () => 1,
        );

        assertSame(
          [name, given.status, spent.status],
          [name, "already", "already"],
        );
      }
    },
    { units: 10 },
  );

  law(
    "halves, less than nothing, and work that says nonsense are refused, and keep nothing aside",
    async ({ credits }) => {
      for (const units of [0.5, -1, Number.NaN, Infinity, 2 ** 53]) {
        await assertThrows(
          () => credits.give(units, { for: "gift:1", until: null }),
          "whole number",
        );
      }

      await assertThrows(
        () =>
          credits.spend({ for: "draft:1", most: 5 }, async () => ({
            used: Number.NaN,
            value: null,
          })),
        "whole number",
      );

      const { left, held } = await credits.state();

      assertSame({ left, held }, { left: 10, held: 0 });
    },
    { units: 10 },
  );

  law(
    "an end below 1_000_000_000_000 is refused, because it is a duration or seconds",
    async ({ credits }) => {
      for (const until of [0, -1, 3_600_000, 31_536_000_000, 1_799_582_400]) {
        await assertThrows(
          () => credits.give(1, { for: "gift:1", until }),
          "For a duration write",
        );
      }

      const log = await credits.log();

      assertSame(log.length, 1);
      assertSame(await credits.left(), 10);
    },
    { units: 10 },
  );

  law(
    "more units than JavaScript can count are refused, and nothing is given",
    async ({ credits, purse }) => {
      await assertThrows(
        () =>
          credits.give(Number.MAX_SAFE_INTEGER, {
            for: "gift:1",
            until: null,
          }),
        "more units",
      );

      assertSame(await credits.left(), 10);
      assertSame(await purse.check(), []);
    },
    { units: 10 },
  );

  law("a page of the log has at least one line", async ({ credits }) => {
    await assertThrows(() => credits.log({ limit: 0 }), "lines");
    await assertThrows(() => credits.log({ before: "x" }), "no line");
  });
};
