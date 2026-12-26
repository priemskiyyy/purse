import { createTestPurse } from "@priemskiyyy/purse/testing";
import { beforeEach, expect, test } from "vitest";

const { purse, customer, advance } = createTestPurse({
  options: { owners: ["user"], units: { credits: {} } },
});

const { credits } = customer("ada");

beforeEach(() => purse.forget({ type: "user", id: "ada" }));

test("a purchase is given once, and what is left of it is taken back", async () => {
  await credits.give(1_000, { for: "purchase:pi_1", until: null });

  expect(
    await credits.give(1_000, { for: "purchase:pi_1", until: null }),
  ).toEqual({ status: "already" });

  await credits.spend({ for: "draft:1", cost: 300 }, async () => null);

  expect(await credits.take({ for: "purchase:pi_1" })).toEqual({
    status: "taken",
    units: 700,
    missing: 300,
  });
});

test("work that was no good is paid back", async () => {
  await credits.give(10, { for: "gift:welcome", until: null });
  await credits.spend({ for: "draft:42", cost: 4 }, async () => null);

  expect(await credits.refund({ for: "draft:42" })).toEqual({
    status: "refunded",
    units: 4,
    ended: 0,
  });
  expect(await credits.left()).toBe(10);
});

test("everything for a screen", async () => {
  await credits.give(10, { for: "gift:welcome", until: null });
  await credits.hold({ for: "draft:43", most: 4, within: "10m" });

  expect(await credits.state()).toMatchObject({
    left: 6,
    held: 4,
    grants: [{ for: "gift:welcome", units: 10, left: 6, until: null }],
    holds: [{ for: "draft:43", most: 4 }],
  });
});

test("the log, page by page", async () => {
  await credits.give(10, { for: "gift:welcome", until: null });
  await credits.spend({ for: "draft:42", cost: 4 }, async () => null);

  const [newest, second] = await credits.log({ limit: 2 });
  const older = await credits.log({ before: second?.id ?? "" });

  expect([newest, second, ...older]).toMatchObject([
    { kind: "charge", for: "draft:42", units: 4 },
    { kind: "hold", for: "draft:42", units: 4 },
    { kind: "give", for: "gift:welcome", units: 10 },
  ]);
  expect(await credits.used({ last: "30d" })).toMatchObject([
    { kind: "draft", units: 4 },
  ]);
});

test("the books are right, old work goes, and so does an account", async () => {
  await credits.give(10, { for: "gift:welcome", until: null });
  await credits.spend({ for: "draft:42", cost: 4 }, async () => null);
  advance("91d");

  expect(await purse.check()).toEqual([]);
  expect(await purse.tidy("90d")).toBe(1);

  await purse.forget({ type: "user", id: "ada" });
  expect(await credits.log()).toEqual([]);
});
