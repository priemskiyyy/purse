import { createTestPurse } from "src/testing/createTestPurse";
import type { MemoryTransaction } from "src/types/MemoryTransaction";
import { memory } from "src/utils/memory";
import { Purse } from "src/utils/Purse";
import { describe, expect, it } from "vitest";

const start = () => {
  const purse = new Purse({
    owners: ["user"],
    units: { credits: {} },
    store: memory(),
  });

  return purse.for({ type: "user", id: "ada" }).credits;
};

describe("memory", () => {
  it("forgets work and used up grants when they are older than that, and says how many", async () => {
    const { purse, customer, advance, now } = createTestPurse({
      options: { owners: ["user"], units: { credits: {} } },
    });

    const { credits } = customer("ada");

    await credits.give(5, { for: "gift:1", until: now() });
    await credits.give(5, { for: "gift:2", until: null });
    await credits.spend({ for: "draft:1", cost: 2 }, async () => null);
    advance("35d");

    expect(await purse.tidy("35d")).toBe(0);
    await credits.spend({ for: "draft:2", cost: 2 }, async () => null);
    advance("1ms");

    expect(await purse.tidy("35d")).toBe(2);
    expect(await purse.tidy("35d")).toBe(0);
    expect(await credits.left()).toBe(1);
  });

  it("cannot take back what somebody else built on", async () => {
    const credits = start();
    const tx: MemoryTransaction = { undo: [] };

    await credits.give(5, { for: "gift:1", until: null, tx });
    await credits.give(5, { for: "gift:2", until: null });

    const [undo] = tx.undo;

    expect(() => undo?.()).toThrow("changed by somebody else");
    expect(await credits.left()).toBe(10);
  });

  it("uses the clock of the machine without one of its own", async () => {
    const credits = start();
    const before = Date.now();

    await credits.give(5, { for: "gift:1", until: null });

    const [line] = await credits.log();

    expect(line?.at.getTime()).toBeGreaterThanOrEqual(before);
    expect(line?.at.getTime()).toBeLessThanOrEqual(Date.now());
  });
});
