import { daily, monthly } from "@priemskiyyy/purse";
import { createTestPurse } from "@priemskiyyy/purse/testing";
import { allowCredits } from "src/allowCredits";
import { plans } from "src/perk";
import { beforeEach, expect, test } from "vitest";

const open = () =>
  createTestPurse({
    options: {
      owners: ["user"],
      units: { credits: { allow: allowCredits }, exports: { allow: daily(3) } },
    },
  });

beforeEach(() => plans.clear());

test("a better plan adds the difference at once, and a worse one waits", async () => {
  const { customer, advance } = open();
  const { credits } = customer("ada");

  await credits.spend({ for: "draft:1", cost: 5 }, async () => null);
  expect(await credits.left()).toBe(15);

  plans.set("ada", { access: "granted", left: 500 });
  expect(await credits.left()).toBe(495);

  // It was paid for this month, so it stays until the month is over.
  await credits.spend({ for: "draft:2", cost: 5 }, async () => null);
  plans.set("ada", { access: "granted", left: 20 });
  expect(await credits.left()).toBe(490);
  advance("31d");
  expect(await credits.left()).toBe(20);
});

test("a shop that does not answer takes nothing away", async () => {
  const { customer } = open();
  const { credits } = customer("ada");

  await credits.spend({ for: "draft:1", cost: 5 }, async () => null);
  plans.set("ada", { access: "unknown" });

  expect(await credits.left()).toBe(15);
});

test("unlimited is counted, and never short", async () => {
  const { customer } = open();
  const { credits } = customer("ada");

  plans.set("ada", { access: "granted", left: "unlimited" });

  expect(
    await credits.spend({ for: "draft:1", cost: 5_000 }, async () => null),
  ).toMatchObject({ status: "done", left: "unlimited" });
  expect(await credits.used({ last: "30d" })).toMatchObject([
    { kind: "draft", units: 5_000 },
  ]);
});

test("a month may begin when somebody paid", async () => {
  const subscription = { startedAt: new Date("2026-12-15T09:30:00Z") };

  const { customer, advance } = createTestPurse({
    options: {
      owners: ["user"],
      units: {
        credits: { allow: monthly(500, { since: subscription.startedAt }) },
      },
    },
  });

  const { credits } = customer("ada");

  await credits.spend({ for: "draft:1", cost: 5 }, async () => null);
  expect(await credits.state()).toMatchObject({
    grants: [{ left: 495, until: new Date("2027-01-15T09:30:00Z") }],
  });
  advance("5d");
  expect(await credits.left()).toBe(500);
});
