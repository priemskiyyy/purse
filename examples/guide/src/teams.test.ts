import { createTestPurse } from "@priemskiyyy/purse/testing";
import { match } from "ts-pattern";
import { expect, test } from "vitest";

const purse = createTestPurse({
  options: { owners: ["user", "team"], units: { credits: {} } },
});

/** Stands for a column of your own table: who pays for this request. */
const payers = new Map<string, "team" | "user">();

test("a request that is sent again is paid by who paid for it before", async () => {
  const team = purse.customer("studio-8", "team").credits;
  const user = purse.customer("ada").credits;

  await team.give(5, { for: "purchase:1", until: null });
  await user.give(100, { for: "purchase:2", until: null });

  const canPay = async (cost: number) => Number(await team.left()) >= cost;

  const draw = async (request: string, cost: number) => {
    const wanted = (await canPay(cost)) ? "team" : "user";
    // Decided once. In a table that is `insert ... on conflict do nothing`, and then a look at what is there.
    const payer = payers.get(request) ?? wanted;

    payers.set(request, payer);

    const { status } = await { team, user }[payer].spend(
      { for: `drawing:${request}`, cost },
      async () => "a cat",
    );

    return `${payer}: ${status}`;
  };

  expect(await draw("1", 10)).toBe("user: done");
  // Now the team could pay. For a team, "drawing:1" is another name, so it would.
  await team.give(1_000, { for: "purchase:3", until: null });
  expect(await draw("1", 10)).toBe("user: already");
  expect(await draw("2", 10)).toBe("team: done");
  expect(await user.left()).toBe(90);
  expect(await team.left()).toBe(995);
});

test("a member of a team spends what the team has, up to a cap", async () => {
  const { credits } = purse.customer("studio-7", "team");

  await credits.give(1_000, { for: "purchase:1", until: null });

  const draw = async (request: string, cost: number) => {
    const drawn = await credits.spend(
      {
        for: `drawing:${request}`,
        cost,
        cap: { name: "member:bob", units: 200, every: "month" },
      },
      async () => "a cat",
    );

    return match(drawn)
      .with({ status: "done" }, ({ value }) => value)
      .with({ status: "short" }, () => "the team has too little")
      .with({ status: "over" }, ({ left }) => `${left} are left for you`)
      .with({ status: "running" }, () => "one moment")
      .with({ status: "already" }, () => "drawn before")
      .exhaustive();
  };

  expect(await draw("1", 150)).toBe("a cat");
  expect(await draw("2", 100)).toBe("50 are left for you");
  expect(await credits.left()).toBe(850);
});
