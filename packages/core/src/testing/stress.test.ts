import { createTestPurse } from "src/testing/createTestPurse";
import { stress } from "src/testing/stress";
import type { AttackRequest } from "src/types/AttackRequest";
import type { Owner } from "src/types/Owner";
import type { Store } from "src/types/Store";
import type { StressFinding } from "src/types/StressFinding";
import { monthly } from "src/utils/monthly";
import { Purse } from "src/utils/Purse";
import { describe, expect, it } from "vitest";

type Act = (request: AttackRequest) => Promise<unknown>;

const write: Act = ({ credits, request, work }) =>
  credits.spend({ for: `draft:${request}`, most: 10 }, async () => ({
    used: await work(),
    value: "Dear Ada",
  }));

const open = () =>
  createTestPurse({
    options: {
      owners: ["user", "team"],
      units: {
        credits: { allow: monthly(20) },
        words: { allow: monthly("unlimited") },
      },
    },
  });

const WRONG: { about: string; act: Act; findings: StressFinding[] }[] = [
  {
    about: "a new name each time",
    act: ({ credits, work }) =>
      credits.spend(
        { for: `draft:${crypto.randomUUID()}`, most: 10 },
        async () => ({ used: await work(), value: null }),
      ),
    findings: [
      "a request did its work more than once",
      "a customer paid more than the work cost",
    ],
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
      "a request did its work more than once",
      "a customer paid less than the work cost",
    ],
  },
  {
    about: "asks the log whether it was done",
    act: async ({ credits, request, work }) => {
      const name = `draft:${request}` satisfies `${string}:${string}`;
      const log = await credits.log({ limit: 1_000 });

      if (log.some((entry) => entry.for === name && entry.kind === "charge")) {
        return;
      }

      const { status } = await credits.hold({ for: name, most: 10 });

      if (status !== "held") {
        return;
      }

      try {
        await credits.charge({ for: name, used: await work() });
      } catch (error) {
        await credits.release({ for: name });

        throw error;
      }
    },
    // Only a double click finds this one.
    findings: ["a request did its work more than once"],
  },
  {
    about: "forgets to let go",
    act: async ({ credits, request, work }) => {
      const name = `draft:${request}` satisfies `${string}:${string}`;
      const held = await credits.hold({ for: name, most: 10, isAlone: true });

      if (held.status === "held") {
        await credits.charge({ for: name, used: await work() });
      }
    },
    findings: ["credits stay aside after the work"],
  },
  {
    about: "charges twice as much",
    act: ({ credits, request, work }) =>
      credits.spend({ for: `draft:${request}`, most: 10 }, async () => ({
        used: 2 * (await work()),
        value: null,
      })),
    findings: ["a customer paid more than the work cost"],
  },
];

describe("stress", () => {
  it("has nothing to say about good code", async () => {
    const { purse } = open();
    const begun = performance.now();

    const report = await stress(write, {
      purse,
      owner: "user",
      unit: "credits",
      times: 500,
      atOnce: 20,
    });

    const seconds = (performance.now() - begun) / 1_000;

    expect(report).toMatchObject({ findings: [], problems: [] });
    // Some clicked twice, some asked again, and some could not pay.
    expect(report.sent).toBeGreaterThan(550);
    expect(report.worked).toBeGreaterThan(200);
    expect(report.worked).toBeLessThan(500);
    expect(report.seconds).toBeGreaterThan(0);
    expect(report.seconds).toBeLessThanOrEqual(seconds + 0.01);
    expect(report.perSecond).toBeGreaterThanOrEqual(
      Math.floor(report.sent / seconds),
    );
    expect(report.waited.p50).toBeLessThanOrEqual(report.waited.p95);
    expect(report.waited.p95).toBeLessThanOrEqual(report.waited.p99);
  });

  it("has other names each time, because what your code saved may be older", async () => {
    const drafts = new Set<string>();
    const { purse } = open();

    const save: Act = async ({ credits, request, work }) => {
      const { status } = await credits.spend(
        { for: `draft:${request}`, most: 10 },
        async () => {
          // A table with this id as its key says no to a second one.
          if (drafts.has(request)) {
            throw new Error("duplicate key");
          }

          const used = await work();

          drafts.add(request);

          return { used, value: null };
        },
      );

      return status;
    };

    const run = () =>
      stress(save, { purse, owner: "user", unit: "credits", times: 100 });

    expect(await run()).toMatchObject({ findings: [], problems: [] });
    expect(await run()).toMatchObject({ findings: [], problems: [] });
  });

  it("reads the whole log, however long it is", async () => {
    const { purse } = open();

    const report = await stress(write, {
      purse,
      owner: "user",
      unit: "credits",
      times: 500,
      customers: 1,
    });

    expect(report).toMatchObject({ findings: [], problems: [], worked: 500 });
  });

  it("counts without a limit, too", async () => {
    const { purse } = open();

    const report = await stress(write, {
      purse,
      owner: "team",
      unit: "words",
      times: 100,
    });

    expect(report).toMatchObject({ findings: [], problems: [], worked: 100 });
  });

  it("knows a price that is fixed, when somebody says it", async () => {
    const { purse } = open();

    const draw: Act = ({ credits, request, work }) =>
      credits.spend({ for: `drawing:${request}`, cost: 3 }, work);

    const report = await stress(draw, {
      purse,
      owner: "user",
      unit: "credits",
      times: 100,
      cost: 3,
    });

    expect(report).toMatchObject({ findings: [], problems: [] });
  });

  it("sees when nobody gets anything, who could pay", async () => {
    const { purse } = open();

    const { findings } = await stress(async () => null, {
      purse,
      owner: "user",
      unit: "credits",
    });

    expect(findings).toEqual(["a customer who can pay gets nothing"]);

    // Also with more customers than requests, somebody has enough for one, and nobody who asked for nothing is missed.
    const report = await stress(write, {
      purse,
      owner: "user",
      unit: "credits",
      times: 10,
      customers: 1_000,
    });

    expect(report.worked).toBeGreaterThan(0);
    expect(report.findings).toEqual([]);
  });

  it("does not mind a month that ends before the books are compared", async () => {
    const { purse, advance } = open();
    let isOver = false;

    const { findings } = await stress(write, {
      purse: {
        forget: (owner: Owner<"user">) => purse.forget(owner),
        for: (owner: Owner<"user">) => {
          const { credits } = purse.for(owner);

          return {
            credits: {
              ...credits,
              state: async () => {
                if (!isOver) {
                  isOver = true;
                  advance("31d");
                }

                return credits.state();
              },
            },
          };
        },
      },
      owner: "user",
      unit: "credits",
      times: 50,
    });

    expect(findings).toEqual([]);
  });

  it("has poor customers, also when a plan gives something", async () => {
    const { purse } = open();

    // 10 customers with 10 requests that cost 5. The plan gives 20, and half of that work costs 25.
    const { worked } = await stress(write, {
      purse,
      owner: "user",
      unit: "credits",
      times: 100,
    });

    expect(worked).toBeLessThan(85);
  });

  it.each(WRONG)("finds $about", async ({ act, findings }) => {
    const { purse } = open();

    const report = await stress(act, {
      purse,
      owner: "user",
      unit: "credits",
      times: 300,
    });

    expect(report.findings).toEqual(findings);
  });

  it("finds a store that loses what two did at once", async () => {
    const { purse } = open();
    const { store } = purse.options;
    let changes = 0;

    const forgetful: Store<unknown> = {
      ...store,
      change: (place, need, run, tx) =>
        store.change(
          place,
          need,
          (seen) => {
            const step = run(seen);

            changes += 1;

            if (changes % 50 !== 0) {
              return step;
            }

            return { ...step, account: seen.account };
          },
          tx,
        ),
    };

    const { findings } = await stress(write, {
      purse: new Purse({ ...purse.options, store: forgetful }),
      owner: "user",
      unit: "credits",
      times: 300,
    });

    expect(findings).toContain("the log and the balance do not agree");
  });

  it("tells what your code threw, and how often", async () => {
    const { purse } = open();
    let count = 0;

    const report = await stress(
      async (given) => {
        count += 1;

        if (count % 10 === 0) {
          throw new Error("too many connections");
        }

        await write(given);
      },
      { purse, owner: "user", unit: "credits", times: 100 },
    );

    expect(report.findings).toEqual([]);
    expect(report.problems).toEqual([
      { message: "too many connections", times: Math.floor(report.sent / 10) },
    ]);
  });

  it("sends the same for the same seed, and leaves nothing behind", async () => {
    const { purse } = open();

    const count = async (seed: number) => {
      const { sent } = await stress(write, {
        purse,
        owner: "user",
        unit: "credits",
        times: 300,
        seed,
      });

      return sent;
    };

    const seen: string[] = [];

    await stress(
      async (given) => {
        const [first] = await given.credits.log({ limit: 1 });

        seen.push(first?.for ?? "nothing");
      },
      { purse, owner: "user", unit: "credits", times: 1 },
    );

    expect(seen[0]).toBe("gift:stress");
    expect(await count(7)).toBe(await count(7));
    expect(await count(7)).not.toBe(await count(8));
    expect(await purse.check()).toEqual([]);
  });

  it.each([
    // It does not look at `before`, or takes the line itself, too.
    () => null,
    (before: string) => `${Number.parseInt(before, 10) + 1}`,
  ])("ends when a store says a line of the log twice", async (misread) => {
    const { purse } = open();
    const { store } = purse.options;

    const broken = new Purse({
      ...purse.options,
      store: {
        ...store,
        log: (place, { limit, before }) => {
          if (before === null) {
            return store.log(place, { limit, before });
          }

          return store.log(place, { limit, before: misread(before) });
        },
      },
    });

    await expect(
      stress(write, {
        purse: broken,
        owner: "user",
        unit: "credits",
        times: 5,
      }),
    ).rejects.toThrow("twice, though only those before");
  });

  it("lets go of its customers when something breaks", async () => {
    const { purse } = open();
    const forgotten: string[] = [];

    const watched = {
      for: () => {
        throw new Error("The database is gone.");
      },
      forget: async ({ id }: { id: string }) => {
        forgotten.push(id);
        await purse.forget({ type: "user", id });
      },
    };

    await expect(
      stress(write, {
        purse: watched,
        owner: "user",
        unit: "credits",
        customers: 3,
      }),
    ).rejects.toThrow("The database is gone.");
    expect(forgotten).toHaveLength(3);
  });

  it.each([{ times: 0 }, { atOnce: 1.5 }, { customers: -1 }])(
    "refuses %o",
    async (options) => {
      const { purse } = open();

      await expect(
        stress(write, { purse, owner: "user", unit: "credits", ...options }),
      ).rejects.toThrow("whole number from 1");
    },
  );
});
