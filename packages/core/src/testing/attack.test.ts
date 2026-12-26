import { attack } from "src/testing/attack";
import type { AttackRequest } from "src/types/AttackRequest";
import type { Finding } from "src/types/Finding";
import { describe, expect, it } from "vitest";

type Act = (request: AttackRequest) => Promise<unknown>;

const write: Act = ({ credits, request, work }) =>
  credits.spend({ for: `draft:${request}`, most: 10 }, async () => ({
    used: await work(),
    value: "Dear Ada",
  }));

const WRONG: { about: string; act: Act; findings: Finding[] }[] = [
  {
    about: "a new name each time",
    act: ({ credits, work }) =>
      credits.spend(
        { for: `draft:${crypto.randomUUID()}`, most: 10 },
        async () => ({ used: await work(), value: null }),
      ),
    findings: [
      "a double click does the work twice",
      "a double click is paid twice",
      "a request that is sent again does the work again",
      "a request that is sent again is paid again",
    ],
  },
  {
    about: "one name for all",
    act: ({ credits, work }) =>
      credits.spend({ for: "draft:ada", most: 10 }, async () => ({
        used: await work(),
        value: null,
      })),
    findings: ["a second request is taken for the first one"],
  },
  {
    about: "looks first, and charges later",
    act: async ({ credits, request, work }) => {
      const left = await credits.left();

      if (left !== "unlimited" && left < 5) {
        return;
      }

      const used = await work();

      await credits.hold({ for: `draft:${request}`, most: used });
      await credits.charge({ for: `draft:${request}`, used });
    },
    findings: [
      "a double click does the work twice",
      "a request that is sent again does the work again",
      "requests at the same time get more than there is",
    ],
  },
  {
    about: "forgets to let go",
    act: async ({ credits, request, work }) => {
      const name = `draft:${request}` satisfies `${string}:${string}`;
      const held = await credits.hold({ for: name, most: 10, isAlone: true });

      if (held.status !== "held") {
        return;
      }

      await credits.charge({ for: name, used: await work() });
    },
    findings: [
      "work that broke keeps credits aside",
      "work that broke cannot be tried again",
    ],
  },
  {
    about: "does not read the answer",
    act: async ({ credits, request, work }) => {
      await credits.hold({ for: `draft:${request}`, most: 10 });
      await credits.charge({ for: `draft:${request}`, used: await work() });
    },
    findings: [
      "a double click does the work twice",
      "a request that is sent again does the work again",
      "somebody without credits gets the work",
      "requests at the same time get more than there is",
      "work that broke keeps credits aside",
    ],
  },
  {
    about: "pays before the work",
    act: async ({ credits, request, work }) => {
      const { status } = await credits.spend(
        { for: `draft:${request}`, cost: 5 },
        async () => null,
      );

      if (status === "done") {
        await work();
      }
    },
    findings: [
      "work that broke is paid",
      "work that broke cannot be tried again",
    ],
  },
  {
    about: "lets go of what another click holds",
    act: async ({ credits, request, work }) => {
      const name = `draft:${request}` satisfies `${string}:${string}`;
      const held = await credits.hold({ for: name, most: 10, isAlone: true });

      if (held.status !== "held") {
        await credits.release({ for: name });

        return;
      }

      try {
        await credits.charge({ for: name, used: await work() });
      } catch (error) {
        await credits.release({ for: name });

        throw error;
      }
    },
    findings: ["a double click is not paid"],
  },
  {
    about: "gives it back when somebody asks again",
    act: async ({ credits, request, work }) => {
      const name = `draft:${request}` satisfies `${string}:${string}`;

      const { status } = await credits.spend(
        { for: name, most: 10 },
        async () => ({ used: await work(), value: null }),
      );

      if (status === "already") {
        await credits.refund({ for: name });
      }
    },
    findings: ["a request that is sent again is not paid"],
  },
  {
    about: "holds for a week",
    act: ({ credits, request, work }) =>
      credits.spend(
        { for: `draft:${request}`, most: 10, within: "7d" },
        async () => ({ used: await work(), value: null }),
      ),
    findings: ["a server that died keeps credits for more than a day"],
  },
  {
    about: "guesses the price",
    act: ({ credits, request, work }) =>
      credits.spend({ for: `draft:${request}`, cost: 4 }, work),
    findings: ["the work costs something else than what it used"],
  },
  {
    about: "forgets the end",
    act: async ({ credits, request, work }) => {
      const { status } = await credits.hold({
        for: `draft:${request}`,
        most: 10,
        isAlone: true,
      });

      if (status === "held") {
        await work();
      }
    },
    findings: [
      "the work costs something else than what it used",
      "credits stay aside after the work",
      "work that broke keeps credits aside",
      "work that broke cannot be tried again",
    ],
  },
  {
    about: "does nothing",
    act: async () => null,
    findings: ["a customer who can pay gets nothing"],
  },
];

describe("attack", () => {
  it("has nothing to say about good code", async () => {
    expect(await attack(write)).toEqual([]);
  });

  it("knows a price that is fixed, when somebody says it", async () => {
    const draw: Act = ({ credits, request, work }) =>
      credits.spend({ for: `drawing:${request}`, cost: 10 }, work);

    expect(await attack(draw, { cost: 10 })).toEqual([]);
    // Nobody can tell a fixed price from a wrong one, but that is all that is wrong with it.
    expect(await attack(draw)).toEqual([
      "the work costs something else than what it used",
    ]);
  });

  it.each([1, 4, 1_000])("sees only a price of %i", async (cost) => {
    const act: Act = ({ credits, request, work }) =>
      credits.spend({ for: `drawing:${request}`, cost }, work);

    expect(await attack(act)).toEqual([
      "the work costs something else than what it used",
    ]);
    expect(await attack(act, { cost })).toEqual([]);
  });

  it("has work that uses as much as somebody says", async () => {
    // `write` holds 10, and pays what the work says.
    expect(await attack(write, { cost: 8 })).toEqual([]);
    expect(await attack(write, { cost: 11 })).toEqual([
      "the work costs something else than what it used",
    ]);
  });

  it("has other names each time, because what your code saved may be older", async () => {
    const drafts = new Map<string, number>();

    const save: Act = async ({ credits, request, work }) => {
      if (drafts.has(request)) {
        return;
      }

      await credits.spend({ for: `draft:${request}`, most: 10 }, async () => {
        const used = await work();

        drafts.set(request, used);

        return { used, value: null };
      });
    };

    expect(await attack(save)).toEqual([]);
    expect(await attack(save)).toEqual([]);
  });

  it("does not mind work that may cost very much", async () => {
    const act: Act = ({ credits, request, work }) =>
      credits.spend({ for: `film:${request}`, most: 5_000 }, async () => ({
        used: await work(),
        value: null,
      }));

    expect(await attack(act)).toEqual([]);
  });

  it.each([0, -1, 1.5])("refuses a cost of %d", async (cost) => {
    await expect(attack(write, { cost })).rejects.toThrow("`cost` is a whole");
  });

  it.each(WRONG)("says what is wrong when code $about", async (wrong) => {
    expect(await attack(wrong.act)).toEqual(wrong.findings);
  });
});
