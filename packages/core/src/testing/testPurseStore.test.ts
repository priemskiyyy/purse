import { runInMemory } from "src/testing/runInMemory";
import { testPurseStore } from "src/testing/testPurseStore";
import type { Grant } from "src/types/Grant";
import type { Store } from "src/types/Store";
import { memory } from "src/utils/memory";
import { describe, expect, it, test } from "vitest";

testPurseStore({
  name: "memory",
  test,
  create: async () => {
    const clock = { time: Date.UTC(2027, 0, 10, 12) };

    return {
      store: memory({ now: () => clock.time }),
      advance: async (length) => {
        clock.time += length;
      },
      now: async () => new Date(clock.time),
      transaction: runInMemory,
    };
  },
});

const listen = async (run: () => Promise<void>) => {
  try {
    await run();
  } catch (error) {
    return String(error);
  }

  return null;
};

/** Each law has somebody new. */
const withoutIds = (said: string | null) =>
  said?.replaceAll(/[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}/gi, "somebody");

const stand = () => 0;

/** Runs the laws on this store, and answers what the broken ones say. With `tick`, its clock goes on by so many milliseconds whenever somebody reads it. */
const judge = async (
  change: (right: Store) => Partial<Store>,
  tick: () => number = stand,
) => {
  const said = new Map<string, string>();
  const laws: [string, () => Promise<void>][] = [];

  testPurseStore({
    name: "wrong",
    test: (name, run) => {
      laws.push([name.replace("wrong: ", ""), run]);
    },
    create: async () => {
      const clock = { time: Date.UTC(2027, 0, 10, 12) };

      const now = () => {
        clock.time += tick();

        return clock.time;
      };

      const right: Store = memory({ now });

      return {
        store: { ...right, ...change(right) },
        advance: async (length) => {
          clock.time += length;
        },
        now: async () => new Date(now()),
        transaction: null,
      };
    },
  });

  for (const [name, run] of laws) {
    const first = await listen(run);

    if (first === null) {
      continue;
    }

    said.set(name, first);

    // Whoever looks for the mistake runs the law again.
    expect(withoutIds(await listen(run))).toBe(withoutIds(first));
  }

  return said;
};

describe("the laws", () => {
  it("have nothing to say about a store that is right", async () => {
    expect(await judge(() => ({}))).toEqual(new Map());
  });

  it("have nothing to say when the clock of the store goes on in the middle of a step", async () => {
    for (const every of [2, 3, 5, 7]) {
      let count = 0;

      const said = await judge(
        () => ({}),
        () => {
          count += 1;

          if (count % every === 0) {
            return 1;
          }

          return 0;
        },
      );

      expect(said).toEqual(new Map());
    }
  });

  it("see a store that never finds a mistake in its books", async () => {
    const said = await judge(() => ({ audit: async () => [] }));

    expect(Array.from(said.keys())).toEqual([
      "somebody who writes behind the back of Purse is seen",
    ]);
  });

  it.each<[string, (right: Store) => Partial<Store>]>([
    ["forgets nobody", () => ({ forget: async () => {} })],
    ["never tidies", () => ({ tidy: async () => 0 })],
    [
      "tidies what is not old",
      (right) => ({ tidy: (older) => right.tidy(older / 100) }),
    ],
    [
      "does not know plans that are used up",
      (right) => ({
        change: (place, need, run, tx) =>
          right.change(
            place,
            need,
            ({ account, ...seen }) => {
              const isShown = ({ left }: Grant) => left > 0;
              const grants = account.grants.filter(isShown);

              return run({ ...seen, account: { ...account, grants } });
            },
            tx,
          ),
      }),
    ],
  ])("see in the random lives a store that %s", async (_, change) => {
    const said = await judge(change);

    expect(Array.from(said.keys()).join()).toContain("step by step");
  });

  it("tell a whole life up to the answer that is not the one of memory", async () => {
    const said = await judge((right) => ({
      used: async (place, last) => {
        const used = await right.used(place, last);

        // Only somebody who used much sees it, so no other law does.
        return used.filter(({ units }) => units < 20);
      },
    }));

    const lives = Array.from(said).filter(([name]) =>
      name.includes("step by step"),
    );

    expect(lives.length).toBeGreaterThan(0);
    expect(lives.length).toBe(said.size);
    expect(lives.at(0)?.[1]).toMatch(
      /`memory\(\)` say something else after: .*\b(?:charge|spend) \d+ for run:/,
    );
  });
});
