import { monthly, Purse } from "@priemskiyyy/purse";
import { createTestPurse } from "@priemskiyyy/purse/testing";
import { openShop } from "src/testing/openShop.fixture";
import { config } from "src/utils/config";
import { runCli } from "src/utils/runCli";
import { beforeEach, describe, expect, it, vi } from "vitest";

const DAY = 86_400_000;

beforeEach(() => {
  // The same as the clock of the test purse.
  vi.useFakeTimers({ now: new Date("2027-01-10T12:00:00Z"), toFake: ["Date"] });

  return () => vi.useRealTimers();
});

describe("the command", () => {
  it.each([[[]], [["--help"]], [["give", "--help"]]])(
    "says what there is for %j, and needs no app for that",
    async (args) => {
      const said: string[] = [];

      const code = await runCli(args, {
        say: (line) => {
          said.push(line);
        },
        complain: () => {
          throw new Error("nothing went wrong");
        },
        load: async () => {
          throw new Error("nobody asked for the app");
        },
      });

      expect(said.join()).toContain("purse show user:ada");
      expect(said.join()).toContain("export default config({ purse");
      expect(code).toBe(0);
    },
  );

  it.each([
    [
      "shwo user:ada",
      'there is no command "shwo". There is show, log, check, give, take, refund, tidy, stress.',
    ],
    ["show", "write it like this: purse show user:ada"],
    ["show ada", '"ada" is nobody. Say who, such as user:ada.'],
    ["show org:x", '"org" is no owner. There is user, team.'],
    ["show user:ada credits", "write it like this: purse show user:ada"],
    ["check --for draft:1", "write it like this: purse check"],
    [
      "log user:ada credit",
      'there is no unit "credit". There is credits, exports.',
    ],
    [
      "log user:ada constructor",
      'there is no unit "constructor". There is credits, exports.',
    ],
    ["log user:ada credits --limit 0", '"0" is no whole number from 1 on.'],
    [
      "log user:ada credits --before x",
      '"x" is no line of the log. Give the `id` of one.',
    ],
    [
      "give user:ada credits 1e3 --for gift:1",
      '"1e3" is no whole number from 1 on.',
    ],
    [
      "give user:ada credits 1.5 --for gift:1",
      '"1.5" is no whole number from 1 on.',
    ],
    [
      "give user:ada credits 9007199254740993 --for gift:1",
      '"9007199254740993" is no whole number from 1 on.',
    ],
    [
      "give user:ada credits 5",
      "say what it is for, such as --for support:42.",
    ],
    [
      "give user:ada credits 5 --for support",
      '"support" does not say what it is for. Write a kind and an id, such as support:42.',
    ],
    [
      "give user:ada credits 5 --for gift:1 --until soon",
      '"soon" is no end. Write 30d, or a day such as 2027-06-01.',
    ],
    [
      "give user:ada credits 5 --for gift:1 --until 2027-02-31",
      '"2027-02-31" is no end. Write 30d, or a day such as 2027-06-01.',
    ],
    [
      "give user:ada credits 5 --for gift:1 --until 2027-01-10",
      '"2027-01-10" is over already, or no time at all.',
    ],
    [
      "give user:ada credits 5 --for gift:1 --until 0d",
      '"0d" is over already, or no time at all.',
    ],
    [
      "give user:ada credits 5 --for gift:1 --until 100000000d",
      '"100000000d" is over already, or no time at all.',
    ],
    ["take user:ada credits", "say what it is for, such as --for support:42."],
    ["tidy old", '"old" is no age. Write 90d.'],
    [
      "tidy 1d",
      "`tidy` keeps at least 35 days, because a cap counts a month, and a late retry has to be known.",
    ],
  ])("refuses `purse %s`, and changes nothing", async (line, message) => {
    const { type, customer } = openShop();

    expect(await type(line)).toEqual([`purse: ${message}`, "ends with 2"]);
    expect(await customer("ada").credits.log()).toEqual([]);
  });

  it("refuses a flag that nobody knows", async () => {
    const [said, end] = await openShop().type("check --jsn");

    expect(said).toContain("'--jsn'");
    expect(end).toBe("ends with 2");
  });

  it.each([undefined, null, 1, {}, { purse: null }, { purse: {} }])(
    "says what is missing when the config exports %j",
    async (exported) => {
      expect(await openShop().typeWith(exported, ["check"])).toEqual([
        "purse: the config exports no purse. Write: export default config({ purse });",
        "ends with 2",
      ]);
    },
  );

  it("closes the database, also when something went wrong", async () => {
    const { type, countClosed } = openShop();

    await type("check");
    await type("show org:x");

    expect(countClosed()).toBe(2);
  });

  it("says that the database is down, and not that the books are wrong", async () => {
    const { purse, typeAt } = openShop();

    const down = {
      ...config({ purse }).purse,
      check: async () => {
        throw new Error("connect ECONNREFUSED 127.0.0.1:5432");
      },
    };

    expect(await typeAt({ purse: down }, "check")).toEqual([
      "purse: connect ECONNREFUSED 127.0.0.1:5432",
      "ends with 2",
    ]);
  });

  it("does not let a database give orders to the terminal", async () => {
    const { typeAt, purse } = openShop();

    const odd = {
      ...config({ purse }).purse,
      check: async () => {
        throw new Error("bad \u001B[2J end\nand \u202Emore");
      },
    };

    expect(await typeAt({ purse: odd }, "check")).toEqual([
      "purse: bad  [2J end\nand  more",
      "ends with 2",
    ]);
  });

  it("does not let a name give orders to the terminal", async () => {
    const { type, customer } = openShop();

    await customer("ada").credits.spend(
      { for: "a:\u001B[2J\n", cost: 1 },
      async () => "text",
    );

    const [line = ""] = await type("log user:ada credits");

    expect(line).toContain("a: [2J ");
    expect(line).not.toMatch(/\p{Cc}/u);
  });

  it("does not let a name turn the line around, or hide in JSON", async () => {
    const { type, customer } = openShop();
    const name = "a:\u202E1\u009B2J\u007F";

    await customer("ada").credits.spend(
      { for: name, cost: 1 },
      async () => "text",
    );

    const [line = ""] = await type("log user:ada credits");
    const [json = ""] = await type("log user:ada credits --limit 1 --json");

    expect(line).not.toMatch(/[\p{Cc}\p{Cf}]/u);
    expect(json.replaceAll("\n", "")).not.toMatch(/[\p{Cc}\p{Cf}]/u);
    // A program that reads it still gets the name as it is.
    expect(JSON.parse(json)).toMatchObject([{ for: name }]);
  });
});

describe("give, take and refund", () => {
  it("takes every duration that Purse does", async () => {
    const { type } = openShop();

    expect(
      await type("give user:ada credits 5 --for gift:1 --until 1.5h"),
    ).toEqual(["given, until 2027-01-10 13:30 UTC: 25 left.", "ends with 0"]);
  });

  it("gives once, says until when, and takes what is still there", async () => {
    const { type, customer } = openShop();

    expect(await type("give user:ada credits 100 --for support:42")).toEqual([
      "given, never ends: 120 left.",
      "ends with 0",
    ]);
    expect(await type("give user:ada credits 100 --for support:42")).toEqual([
      "that was given before, so nothing changed.",
      "ends with 0",
    ]);
    expect(
      await type("give user:ada credits 5 --for gift:1 --until 30d"),
    ).toEqual(["given, until 2027-02-09 12:00 UTC: 125 left.", "ends with 0"]);
    expect(
      await type("give user:ada credits 5 --for gift:2 --until 2027-06-01"),
    ).toEqual(["given, until 2027-06-01 00:00 UTC: 130 left.", "ends with 0"]);

    const { credits } = customer("ada");

    await credits.spend({ for: "draft:1", cost: 28 }, async () => "text");

    // 20 are of the plan, 5 and 3 of the presents that end first.
    expect(await type("take user:ada credits --for gift:2")).toEqual([
      "2 taken. 3 were spent, held or ended already.",
      "ends with 0",
    ]);
    expect(await type("take user:ada credits --for gift:2")).toEqual([
      "that was taken before, so nothing changed.",
      "ends with 0",
    ]);
    expect(await type("take user:ada credits --for support:42")).toEqual([
      "100 taken.",
      "ends with 0",
    ]);
    expect(await type("take user:ada credits --for support:43")).toEqual([
      "nothing was given under that name.",
      "ends with 1",
    ]);
  });

  it("pays work back", async () => {
    const { type, customer, advance } = openShop();
    const { credits } = customer("ada");

    await credits.spend({ for: "draft:1", cost: 3 }, async () => "text");
    await credits.give(5, {
      for: "gift:1",
      until: new Date(Date.now() + DAY),
    });
    await credits.spend({ for: "draft:2", cost: 4 }, async () => "text");
    advance("2d");

    expect(await type("refund user:ada credits --for draft:1")).toEqual([
      "3 came back.",
      "ends with 0",
    ]);
    expect(await type("refund user:ada credits --for draft:1")).toEqual([
      "that was refunded before, so nothing changed.",
      "ends with 0",
    ]);
    expect(await type("refund user:ada credits --for draft:2")).toEqual([
      "0 came back. 4 had ended in the meantime.",
      "ends with 0",
    ]);
    expect(await type("refund user:ada credits --for draft:3")).toEqual([
      "nothing was paid under that name.",
      "ends with 1",
    ]);
  });
});

describe("show and log", () => {
  it("shows what somebody has, holds and used", async () => {
    const { type, customer } = openShop();
    const { credits } = customer("ada");

    await credits.give(100, { for: "support:42", until: null });
    await credits.spend({ for: "draft:1", cost: 3 }, async () => "text");
    await credits.spend({ for: "draft:2", cost: 4 }, async () => "text");
    await credits.spend({ for: "image:1", cost: 1 }, async () => "picture");
    await credits.hold({ for: "film:1", most: 30 });

    expect(await type("show user:ada")).toEqual([
      "credits: 82 left, 30 held",
      "  82 of 100  support:42  never ends",
      "  holds 30   film:1      until 2027-01-10 12:10 UTC",
      "  used in 30 days: draft 7, image 1",
      "exports: 0 left",
      "ends with 0",
    ]);
  });

  it("knows who may have as many as they like", async () => {
    const { typeWith } = openShop();

    const { purse } = createTestPurse({
      options: {
        owners: ["user"],
        units: { credits: { allow: monthly("unlimited") } },
      },
    });

    expect(await typeWith({ purse }, ["show", "user:ada"])).toEqual([
      "credits: unlimited",
      "ends with 0",
    ]);
    expect(
      await typeWith({ purse }, [
        "give",
        "user:ada",
        "credits",
        "5",
        "--for",
        "gift:1",
      ]),
    ).toEqual(["given, never ends: unlimited.", "ends with 0"]);
  });

  it("tells everything page by page, and the story of one name", async () => {
    const { type, customer, advance } = openShop();
    const { credits } = customer("ada");

    await credits.spend({ for: "draft:1", cost: 3 }, async () => "text");
    advance("1m");
    await credits.refund({ for: "draft:1" });

    expect(await type("log user:ada credits")).toEqual([
      "2027-01-10 12:01:00  refund  3   draft:1                         #4",
      "2027-01-10 12:00:00  charge  3   draft:1                         #3",
      "2027-01-10 12:00:00  hold    3   draft:1                         #2",
      "2027-01-10 12:00:00  give    20  allow:2027-02-01T00:00:00.000Z  #1",
      "ends with 0",
    ]);
    expect(await type("log user:ada credits --limit 1")).toEqual([
      "2027-01-10 12:01:00  refund  3  draft:1  #4",
      "There may be more: --before 4",
      "ends with 0",
    ]);
    expect(await type("log user:ada credits --before 2 --limit 5")).toEqual([
      "2027-01-10 12:00:00  give  20  allow:2027-02-01T00:00:00.000Z  #1",
      "ends with 0",
    ]);
    expect(await type("log user:ada credits --for draft:1")).toEqual([
      "2027-01-10 12:01:00  refund  3  draft:1  #4",
      "2027-01-10 12:00:00  charge  3  draft:1  #3",
      "2027-01-10 12:00:00  hold    3  draft:1  #2",
      "ends with 0",
    ]);
    expect(await type("log user:ada credits --for draft:2")).toEqual([
      'nothing happened under the name "draft:2".',
      "ends with 1",
    ]);
    expect(await type("log user:bob credits")).toEqual([
      "nothing happened.",
      "ends with 0",
    ]);
  });

  it("finds a name that is many pages back", async () => {
    const { type, customer } = openShop();
    const { credits } = customer("ada");

    await credits.give(1, { for: "gift:first", until: null });

    for (let count = 0; count < 1_100; count += 1) {
      await credits.give(1, { for: `gift:${count}`, until: null });
    }

    const [line, end] = await type("log user:ada credits --for gift:first");

    expect(line).toMatch(/give {2}1 {2}gift:first {2}#2$/);
    expect(end).toBe("ends with 0");
  });
});

describe("check and tidy", () => {
  it("ends with 1 when an account is wrong", async () => {
    const { type, typeAt, purse } = openShop();

    expect(await type("check")).toEqual([
      "Every account is right.",
      "ends with 0",
    ]);

    const wrong = {
      owner: { type: "user", id: "ada" },
      unit: "credits",
      log: 25,
      there: 21,
    };

    const odd = {
      ...config({ purse }).purse,
      check: async () => [wrong],
    };

    expect(await typeAt({ purse: odd }, "check")).toEqual([
      "user:ada credits: the log says 25, and 21 are there.",
      "ends with 1",
    ]);
    expect(await typeAt({ purse: odd }, "check --json")).toEqual([
      JSON.stringify([wrong], null, 2),
      "ends with 1",
    ]);
  });

  it("forgets old closed work", async () => {
    const { type, customer, advance } = openShop();

    await customer("ada").credits.spend(
      { for: "draft:1", cost: 3 },
      async () => "text",
    );
    advance("100d");

    expect(await type("tidy 90d")).toEqual([
      "1 forgotten. The log stays.",
      "ends with 0",
    ]);
  });
});

describe("stress", () => {
  it("does nothing until somebody says that the database is one for tests", async () => {
    const { type, purse } = openShop();
    const forget = vi.spyOn(purse, "forget");

    expect(await type("stress user credits")).toEqual([
      "purse: this writes to the database of your config, as fast as it can. Say --yes when it is one for tests.",
      "ends with 2",
    ]);
    expect(forget).not.toHaveBeenCalled();
  });

  it("says how fast it is, and that the books are right", async () => {
    const { type, purse } = openShop();
    const forget = vi.spyOn(purse, "forget");

    const [speed, waits, ...rest] = await type(
      "stress team exports --times 100 --at-once 5 --customers 4 --yes",
    );

    expect(speed).toMatch(
      /^1\d{2} requests of 4 customers, 5 at once, in [\d.]+ s: \d+ a second\.$/,
    );
    expect(waits).toMatch(
      /^Beside the work, 50 of 100 took [\d.]+ ms at most, 95 took [\d.]+ ms, and 99 took [\d.]+ ms\.$/,
    );
    expect(rest).toEqual([
      "Everybody paid for the work that they got, once.",
      "ends with 0",
    ]);
    expect(forget).toHaveBeenCalledTimes(4);
  });

  it("has a thousand requests when nobody says how many", async () => {
    const { type } = openShop();

    const [answer = ""] = await type("stress user credits --yes --json");

    expect(JSON.parse(answer)).toMatchObject({
      times: 1_000,
      atOnce: 10,
      customers: 10,
      findings: [],
      problems: [],
    });
  });

  it("ends with 1 when the books are wrong, or the database says no", async () => {
    const { typeAt, purse } = openShop();
    const { store } = purse.options;

    const broken = new Purse({
      ...purse.options,
      store: {
        ...store,
        change: async (place, need, run, tx) => {
          if (need(0).holds.some((name) => name.startsWith("stress:r1-"))) {
            throw new Error("too many connections");
          }

          return store.change(place, need, run, tx);
        },
        log: async () => [],
      },
    });

    const [, , ...rest] = await typeAt(
      config({ purse: broken }),
      "stress user credits --times 20 --yes",
    );

    expect(rest).toEqual([
      "Wrong: a customer paid less than the work cost.",
      "Wrong: the log and the balance do not agree.",
      expect.stringMatching(/^\d times: too many connections$/),
      "ends with 1",
    ]);
  });

  it.each([
    [
      "stress user credit --yes",
      'there is no unit "credit". There is credits, exports.',
    ],
    ["stress org credits --yes", '"org" is no owner. There is user, team.'],
    [
      "stress user credits --times 0 --yes",
      '"0" is no whole number from 1 on.',
    ],
    [
      "stress user credits --at-once many --yes",
      '"many" is no whole number from 1 on.',
    ],
  ])("refuses %s", async (line, message) => {
    const { type } = openShop();

    expect(await type(line)).toEqual([`purse: ${message}`, "ends with 2"]);
  });
});

it("says where the tables come from when they are not there", async () => {
  const { typeAt, purse } = openShop();

  const empty = new Purse({
    ...purse.options,
    store: {
      ...purse.options.store,
      look: async () => {
        throw new Error('relation "purse_accounts" does not exist');
      },
    },
  });

  const [said = ""] = await typeAt(config({ purse: empty }), "show user:ada");

  expect(said).toContain('relation "purse_accounts" does not exist');
  expect(said).toContain("`schema` of your store has them");
});

describe("--json", () => {
  it("says the same for a program", async () => {
    const { type } = openShop();

    const ask = async (line: string) => {
      const [text = "", end] = await type(`${line} --json`);
      const value: unknown = JSON.parse(text);

      return [value, end];
    };

    expect(await ask("give user:ada credits 5 --for gift:1")).toEqual([
      { status: "given", left: 25 },
      "ends with 0",
    ]);
    expect(await ask("show user:ada")).toMatchObject([
      {
        credits: { left: 25, held: 0, grants: [{ left: 20 }, { left: 5 }] },
        exports: { left: 0, used: [] },
      },
      "ends with 0",
    ]);
    expect(await ask("log user:ada credits --for gift:1")).toMatchObject([
      [{ kind: "give", units: 5, at: "2027-01-10T12:00:00.000Z" }],
      "ends with 0",
    ]);
    expect(await ask("refund user:ada credits --for draft:1")).toEqual([
      { status: "unknown" },
      "ends with 1",
    ]);
    expect(await ask("tidy 90d")).toEqual([{ forgotten: 0 }, "ends with 0"]);
  });
});
