import { createTestPurse } from "src/testing/createTestPurse";
import { runInMemory } from "src/testing/runInMemory";
import { monthly } from "src/utils/monthly";
import { describe, expect, it } from "vitest";

const start = () =>
  createTestPurse({
    options: {
      owners: ["user", "team"],
      units: { credits: { allow: monthly(5) }, exports: {} },
    },
  });

describe("createTestPurse", () => {
  it("has your units, and a clock that a test moves", async () => {
    const { customer, advance, now } = start();
    const { credits } = customer("ada");

    await credits.spend({ for: "draft:1", cost: 5 }, async () => null);
    expect(await credits.left()).toBe(0);

    advance("22d");
    expect(now()).toEqual(new Date("2027-02-01T12:00:00Z"));
    expect(await credits.left()).toBe(5);
  });

  it("begins when the test says so", () => {
    const { now } = createTestPurse(
      { options: { owners: ["user"], units: {} } },
      { now: "2028-02-29T00:00:00Z" },
    );

    expect(now()).toEqual(new Date("2028-02-29T00:00:00Z"));
  });

  it("knows a team from a user with the same id", async () => {
    const { customer } = start();

    await customer("ada", "team").exports.give(3, {
      for: "gift:1",
      until: null,
    });

    expect(await customer("ada").exports.left()).toBe(0);
    expect(await customer("ada", "team").exports.left()).toBe(3);
  });

  it("takes the transaction of a database, which it cannot join", async () => {
    const { exports } = start().customer("ada");
    const tx = { query: "the client of a database" };

    await exports.give(3, { for: "gift:1", until: null, tx });
    expect(await exports.left()).toBe(3);
  });

  it("joins a transaction in memory, such as that of Relay", async () => {
    const { exports } = start().customer("ada");

    const failed = runInMemory(async (tx) => {
      await exports.give(3, { for: "gift:1", until: null, tx });

      throw new Error("rolled back");
    });

    await expect(failed).rejects.toThrow("rolled back");
    expect(await exports.left()).toBe(0);
  });
});
