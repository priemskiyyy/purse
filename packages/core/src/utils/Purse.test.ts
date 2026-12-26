import { acceptAnyTransaction } from "src/testing/acceptAnyTransaction";
import { createTestPurse } from "src/testing/createTestPurse";
import type { Allowance } from "src/types/Allowance";
import type { Store } from "src/types/Store";
import { daily } from "src/utils/daily";
import { memory } from "src/utils/memory";
import { monthly } from "src/utils/monthly";
import { Purse } from "src/utils/Purse";
import { PurseError } from "src/utils/PurseError";
import { weekly } from "src/utils/weekly";
import { describe, expect, it } from "vitest";

const create = (store = acceptAnyTransaction(memory())) =>
  new Purse({
    owners: ["user"],
    units: { credits: { allow: monthly(20) } },
    store,
  });

/** A store that does what it is asked, and loses the answer of these changes. */
const loseAnswers = (lost: number[]): Store<unknown> => {
  const store = acceptAnyTransaction(memory());
  let count = 0;

  return {
    ...store,
    change: async (place, need, run, tx) => {
      const answer = await store.change(place, need, run, tx);

      count += 1;

      if (lost.includes(count)) {
        throw new Error("the connection was cut");
      }

      return answer;
    },
  };
};

const readCode = (run: () => unknown) => {
  try {
    run();
  } catch (error) {
    return error instanceof PurseError && error.code;
  }

  return null;
};

describe("Purse", () => {
  it("finds a wrong configuration at the start", () => {
    const store = memory();

    const wrong = [
      () => new Purse({ owners: ["user:x"], units: {}, store }),
      () => new Purse({ owners: [""], units: {}, store }),
      () =>
        new Purse({
          owners: ["user"],
          units: { credits: { low: 0.5 } },
          store,
        }),
      () =>
        new Purse({
          owners: ["user"],
          units: { credits: { allow: monthly(-1) } },
          store,
        }),
      () =>
        new Purse({
          owners: ["user"],
          units: { credits: { allow: weekly(1.5) } },
          store,
        }),
      () =>
        new Purse({
          owners: ["user"],
          units: {
            credits: { allow: { units: 1, until: new Date(Number.NaN) } },
          },
          store,
        }),
      () =>
        new Purse({
          owners: ["user"],
          units: {
            credits: { allow: monthly(1, { since: new Date(Number.NaN) }) },
          },
          store,
        }),
    ];

    expect(wrong.map(readCode)).toEqual(
      wrong.map(() => "INVALID_CONFIGURATION"),
    );
    expect(
      readCode(
        () =>
          new Purse({
            owners: ["user"],
            units: { credits: { allow: daily(1) } },
            store,
          }),
      ),
    ).toBeNull();
  });

  it.each(["", " ", "\n"])(
    "refuses an owner without an id, who would be everybody: %j",
    (id) => {
      const purse = create();

      expect(readCode(() => purse.for({ type: "user", id }))).toBe(
        "INVALID_INPUT",
      );
    },
  );

  it("forgets nobody whom it does not know", async () => {
    await expect(create().forget({ type: "user", id: "" })).rejects.toThrow(
      "The id of an owner",
    );
  });

  it("charges once when the answer of the store is lost", async () => {
    // The first change holds, and the second and the third one charge.
    const purse = create(loseAnswers([2, 3]));
    const { credits } = purse.for({ type: "user", id: "ada" });

    const answer = await credits.spend(
      { for: "draft:1", cost: 5 },
      async () => "Dear Ada",
    );

    expect(answer).toMatchObject({ status: "done", used: 5, left: 15 });
    expect(await credits.left()).toBe(15);
  });

  it("gives up when the store stays away, and says why", async () => {
    const purse = create(loseAnswers([2, 3, 4]));
    const { credits } = purse.for({ type: "user", id: "ada" });

    await expect(
      credits.spend({ for: "draft:1", cost: 5 }, async () => null),
    ).rejects.toThrow("the connection was cut");
  });

  it("loses no work when the shop breaks while it is done", async () => {
    let asked = 0;

    const { credits } = new Purse({
      owners: ["user"],
      units: {
        credits: {
          allow: async () => {
            asked += 1;

            if (asked > 1) {
              throw new Error("the shop is down");
            }

            return monthly(20);
          },
        },
      },
      store: memory(),
    }).for({ type: "user", id: "ada" });

    expect(
      await credits.spend({ for: "draft:1", cost: 5 }, async () => "Dear Ada"),
    ).toMatchObject({ status: "done", value: "Dear Ada", left: 15 });

    asked = 0;

    const chat = await credits.stream(
      { for: "chat:1", most: 5 },
      async function* (cost) {
        cost.add(2);
        yield "Dear Ada";
      },
    );

    if (chat.status !== "open") {
      throw new Error(`the chat is ${chat.status}`);
    }

    const words: string[] = [];

    for await (const word of chat.value) {
      words.push(word);
    }

    expect(words).toEqual(["Dear Ada"]);
    expect(await chat.done).toMatchObject({ status: "charged", left: 13 });

    // Only finished work is that important. Whoever just asks hears what is wrong.
    await expect(credits.left()).rejects.toThrow("the shop is down");
  });

  it("gives nothing more to somebody whose plan ends while they work", async () => {
    const plan: { now: Allowance | null } = { now: monthly(20) };

    const { purse, advance } = createTestPurse({
      options: {
        owners: ["user"],
        units: { credits: { allow: () => plan.now } },
      },
    });

    const { credits } = purse.for({ type: "user", id: "ada" });

    const cancel = async () => {
      plan.now = null;
      advance("31d");

      return 1;
    };

    // The month is over, and nobody paid for another one.
    expect(
      await credits.spend({ for: "film:1", cost: 5, within: "60d" }, cancel),
    ).toMatchObject({ status: "done", used: 5, lost: 0, left: 0 });

    plan.now = monthly(20);
    expect(await credits.left()).toBe(20);

    await expect(
      credits.spend({ for: "film:2", cost: 5, within: "60d" }, async () => {
        await cancel();

        throw new Error("the model is down");
      }),
    ).rejects.toThrow("the model is down");
    expect(await credits.left()).toBe(0);
  });

  it.each([
    { about: "less than a day earlier is the same one", ms: 1, left: 20 },
    { about: "a day earlier is another one", ms: 0, left: 40 },
  ])("a plan that ends $about", async ({ ms, left }) => {
    const plan: { until: Date } = { until: new Date("2027-01-20T12:00:00Z") };

    const { customer } = createTestPurse({
      options: {
        owners: ["user"],
        units: { credits: { allow: () => ({ units: 20, ...plan }) } },
      },
    });

    const { credits } = customer("ada");

    await credits.give(0, { for: "gift:1", until: null });
    plan.until = new Date(Date.UTC(2027, 0, 19, 12) + ms);

    expect(await credits.left()).toBe(left);
  });

  it("knows a plan without a limit, also when the shop breaks", async () => {
    let isDown = false;

    const { credits } = new Purse({
      owners: ["user"],
      units: {
        credits: {
          allow: async () => {
            if (isDown) {
              throw new Error("the shop is down");
            }

            return monthly("unlimited");
          },
        },
      },
      store: memory(),
    }).for({ type: "user", id: "ada" });

    const done = await credits.spend({ for: "draft:1", cost: 5 }, async () => {
      isDown = true;
    });

    expect(done).toMatchObject({ used: 5, left: "unlimited", warning: null });
  });

  it("warns nobody who has no limit by now", async () => {
    const plan: { now: Allowance } = { now: monthly(10) };

    const { credits } = new Purse({
      owners: ["user"],
      units: { credits: { allow: () => plan.now, low: 5 } },
      store: memory(),
    }).for({ type: "user", id: "ada" });

    await credits.hold({ for: "run:1", most: 8 });
    plan.now = monthly("unlimited");

    expect(await credits.charge({ for: "run:1", used: 8 })).toMatchObject({
      left: "unlimited",
      warning: null,
    });
  });

  it("lets go of broken work while the shop is down", async () => {
    let isDown = false;

    const { credits } = new Purse({
      owners: ["user"],
      units: {
        credits: {
          allow: async () => {
            if (isDown) {
              throw new Error("the shop is down");
            }

            return monthly(20);
          },
        },
      },
      store: memory(),
    }).for({ type: "user", id: "ada" });

    await expect(
      credits.spend({ for: "draft:1", cost: 5 }, async () => {
        isDown = true;

        throw new Error("the model is down");
      }),
    ).rejects.toThrow("the model is down");

    isDown = false;
    expect(await credits.state()).toMatchObject({ left: 20, held: 0 });
  });

  it("says what is wrong with an end that is none", async () => {
    const { credits } = create().for({ type: "user", id: "ada" });
    const untyped: { [name: string]: unknown } = { for: "gift:1" };

    await expect(
      Reflect.apply(credits.give, credits, [5, untyped]),
    ).rejects.toMatchObject({ code: "INVALID_INPUT" });
  });

  it("tells what broke first when letting go breaks too", async () => {
    const purse = create(loseAnswers([2]));
    const { credits } = purse.for({ type: "user", id: "ada" });

    await expect(
      credits.spend({ for: "draft:1", cost: 5 }, async () => {
        throw new Error("the model is down");
      }),
    ).rejects.toThrow("the model is down");
  });

  it("does the work, and is not paid, when somebody let it go in the meantime", async () => {
    const { credits } = create().for({ type: "user", id: "ada" });

    const answer = await credits.spend(
      { for: "draft:1", cost: 5 },
      async () => {
        await credits.release({ for: "draft:1" });

        return "Dear Ada";
      },
    );

    expect(answer).toEqual({
      status: "done",
      value: "Dear Ada",
      used: 0,
      lost: 5,
      left: 20,
      warning: null,
    });
  });

  it("tells a stream that is closed twice about one end", async () => {
    const { credits } = create().for({ type: "user", id: "ada" });

    const chat = await credits.stream(
      { for: "chat:1", most: 5 },
      async function* ({ add }) {
        add(1);
        yield "a";
      },
    );

    if (chat.status !== "open") {
      throw new Error(chat.status);
    }

    await Promise.all([chat.value.return(), chat.value.return()]);

    const log = await credits.log();

    expect(log.map(({ kind }) => kind)).toEqual(["release", "hold", "give"]);
    expect(await chat.done).toMatchObject({ used: 0, left: 20 });
  });

  it("refuses a stream that made more than one balance can count", async () => {
    const { credits } = create().for({ type: "user", id: "ada" });

    const chat = await credits.stream(
      { for: "chat:1", most: 10 },
      async function* ({ add }) {
        add(2 ** 50);
        add(1);
        yield "text";
      },
    );

    if (chat.status !== "open") {
      throw new Error("nobody else works");
    }

    await chat.value.next();

    await expect(chat.value.next()).rejects.toThrow(
      "more units than one balance can count",
    );
    await expect(chat.done).rejects.toMatchObject({ code: "INVALID_INPUT" });
  });

  it("tells the end of a stream when it could not be paid", async () => {
    const purse = create(loseAnswers([2, 3, 4]));
    const { credits } = purse.for({ type: "user", id: "ada" });

    const chat = await credits.stream(
      { for: "chat:1", most: 5 },
      async function* ({ add }) {
        add(1);
        yield "a";
      },
    );

    if (chat.status !== "open") {
      throw new Error(chat.status);
    }

    const { value, done } = chat;

    await value.next();
    await expect(value.next()).rejects.toThrow("the connection was cut");
    await expect(done).rejects.toThrow("the connection was cut");
  });
});
