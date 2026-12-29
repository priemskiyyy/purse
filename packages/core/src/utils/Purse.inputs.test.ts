import { acceptAnyTransaction } from "src/testing/acceptAnyTransaction";
import { createTestPurse } from "src/testing/createTestPurse";
import type { Allowance } from "src/types/Allowance";
import type { Cap } from "src/types/Cap";
import type { Every } from "src/types/Every";
import type { Name } from "src/types/Name";
import { memory } from "src/utils/memory";
import { monthly } from "src/utils/monthly";
import { Purse } from "src/utils/Purse";
import { PurseError } from "src/utils/PurseError";
import { describe, expect, it } from "vitest";

const LARGEST = 2 ** 50;
const PERIODS: Every[] = ["day", "week", "month"];
const HOLD: { for: Name; most: number } = { for: "draft:1", most: 5 };

const open = async () => {
  const purse = createTestPurse({
    options: { owners: ["user"], units: { credits: {} } },
  });

  const { credits } = purse.customer("ada");

  await credits.give(100, { for: "gift:1", until: null });

  return credits;
};

const readCode = async (run: () => Promise<unknown>) => {
  try {
    await run();
  } catch (error) {
    return error instanceof PurseError && error.code;
  }

  return null;
};

/** As if it came out of a database, where no compiler looks. */
const readYear = <Rule extends { every: Every }>(rule: Rule) => {
  Reflect.set(rule, "every", "year");

  return rule;
};

describe("what a caller gives", () => {
  it.each([0.5, -1, Number.NaN, LARGEST + 1])(
    "is refused everywhere when it is %s units",
    async (units) => {
      const credits = await open();
      const cap: Cap = { name: "daily", units, every: "day" };

      const codes = [
        await readCode(() => credits.hold({ for: "draft:1", most: units })),
        await readCode(() => credits.hold({ ...HOLD, cap })),
        await readCode(() => credits.charge({ for: "draft:1", used: units })),
        await readCode(() => credits.give(units, { for: "a:1", until: null })),
      ];

      expect(codes).toEqual(codes.map(() => "INVALID_INPUT"));
      expect(await credits.log()).toHaveLength(1);
    },
  );

  it("may be as many units as one call can name, and four times that in one balance", async () => {
    const purse = createTestPurse({
      options: { owners: ["user"], units: { credits: {} } },
    });

    const { credits } = purse.customer("ada");
    const names: Name[] = ["gift:1", "gift:2", "gift:3", "gift:4"];

    for (const name of names) {
      await credits.give(LARGEST, { for: name, until: null });
    }

    expect(await credits.left()).toBe(4 * LARGEST);
    expect(
      await readCode(() => credits.give(1, { for: "gift:5", until: null })),
    ).toBe("INVALID_INPUT");
  });

  it("is refused everywhere when it is a name that says nothing", async () => {
    const credits = await open();
    const draft = { id: undefined };
    const name: Name = `draft:${draft.id}`;

    const codes = [
      await readCode(() => credits.hold({ for: name, most: 1 })),
      await readCode(() => credits.charge({ for: name, used: 1 })),
      await readCode(() => credits.release({ for: name })),
      await readCode(() => credits.refund({ for: name })),
      await readCode(() => credits.give(1, { for: name, until: null })),
      await readCode(() => credits.take({ for: name })),
    ];

    expect(codes).toEqual(codes.map(() => "INVALID_NAME"));
  });

  it("is a name of up to 500 characters", async () => {
    const credits = await open();
    const longest: Name = `draft:${"x".repeat(494)}`;

    expect(await credits.hold({ for: longest, most: 1 })).toMatchObject({
      status: "held",
    });
    expect(
      await readCode(() => credits.hold({ for: `${longest}x`, most: 1 })),
    ).toBe("INVALID_NAME");
  });

  it.each(PERIODS)("may have a cap for each %s", async (every) => {
    const credits = await open();
    const cap: Cap = { name: "some", units: 5, every };

    expect(await credits.hold({ ...HOLD, cap })).toMatchObject({
      status: "held",
    });
    expect(await credits.hold({ ...HOLD, for: "draft:2", cap })).toMatchObject({
      status: "over",
    });
  });

  it("has a cap with a name and a period, or it is refused", async () => {
    const credits = await open();
    const cap: Cap = { name: "daily", units: 5, every: "day" };

    const caps = [
      { ...cap, name: "" },
      { ...cap, name: "x".repeat(501) },
      readYear({ ...cap }),
    ];

    for (const wrong of caps) {
      const code = await readCode(() => credits.hold({ ...HOLD, cap: wrong }));

      expect(code).toBe("INVALID_INPUT");
    }
  });
});

describe("a plan that comes out of a database", () => {
  it("is refused when its period is none", async () => {
    const purse = new Purse({
      owners: ["user"],
      units: {
        credits: { allow: () => readYear({ units: 20, every: "month" }) },
      },
      store: acceptAnyTransaction(memory()),
    });

    const { credits } = purse.for({ type: "user", id: "ada" });

    expect(await readCode(() => credits.left())).toBe("INVALID_INPUT");
  });

  const wrong: { what: string; allow: Allowance }[] = [
    { what: "an end in seconds", allow: { units: 20, until: 1_799_582_400 } },
    { what: "a duration as its end", allow: { units: 20, until: 3_600_000 } },
    {
      what: "a beginning in seconds",
      allow: monthly(20, { since: 1_799_582_400 }),
    },
    {
      what: "a duration as its beginning",
      allow: monthly(20, { since: 3_600_000 }),
    },
  ];

  it.each(wrong)("is refused when it has $what", async ({ allow }) => {
    const { credits } = createTestPurse({
      options: { owners: ["user"], units: { credits: { allow: () => allow } } },
    }).customer("ada");

    expect(await readCode(() => credits.left())).toBe("INVALID_INPUT");
  });

  it.each(wrong)(
    "is refused when the app starts, if $what is written into the options",
    async ({ allow }) => {
      const code = await readCode(
        async () =>
          new Purse({
            owners: ["user"],
            units: { credits: { allow } },
            store: memory(),
          }),
      );

      expect(code).toBe("INVALID_CONFIGURATION");
    },
  );
});

describe("a unit without a name", () => {
  it("is found at the start", async () => {
    const code = await readCode(
      async () =>
        new Purse({ owners: ["user"], units: { "": {} }, store: memory() }),
    );

    expect(code).toBe("INVALID_CONFIGURATION");
  });
});

describe("work that says what it used", () => {
  it.each([null, "Dear Ada", {}, undefined])(
    "is refused when it only says %j, and keeps nothing aside",
    async (said) => {
      const credits = await open();

      // As JavaScript calls it, where no compiler looks.
      await expect(
        Reflect.apply(credits.spend, credits, [HOLD, async () => said]),
      ).rejects.toThrow("has to say what it used");
      expect(await credits.left()).toBe(100);
    },
  );

  it("is refused when a stream adds half a unit, which costs nothing", async () => {
    const credits = await open();

    const chat = await credits.stream(HOLD, async function* ({ add }) {
      add(0.5);
      yield "Dear";
    });

    if (chat.status !== "open") {
      throw new Error("There are 100 credits.");
    }

    await expect(chat.value.next()).rejects.toThrow("whole number");
    expect(await chat.done).toMatchObject({ used: 0, left: 100 });
  });

  it("streams once, when two ask at the same time", async () => {
    const credits = await open();

    const write = async function* () {
      yield "Dear";
    };

    const first = await credits.stream(HOLD, write);
    const second = await credits.stream(HOLD, write);

    expect([first.status, second.status]).toEqual(["open", "running"]);
  });
});
