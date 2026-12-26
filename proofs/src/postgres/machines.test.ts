import { setTimeout as sleep } from "node:timers/promises";
import { startMachines } from "src/postgres/startMachines.fixture";
import { expect, test } from "vitest";

test(
  "four servers at once never do more than there are credits for",
  { timeout: 60_000 },
  async () => {
    const all = await startMachines({
      name: "four",
      units: 100,
      pieces: 60,
      seconds: 600,
    });

    for (let machine = 0; machine < 4; machine += 1) {
      all.start();
    }

    await all.waitForAll();

    // 33 times 3 is 99.
    expect(await all.countWritten()).toEqual({ all: 33, different: 33 });
    expect(await all.credits.left()).toBe(1);
    expect(await all.purse.check()).toEqual([]);

    await all.close();
  },
);

test(
  "servers that die: all work is done in the end, and paid once",
  { timeout: 120_000 },
  async ({ annotate }) => {
    const pieces = 800;
    const units = pieces * 3;

    const all = await startMachines({
      name: "dying",
      units,
      pieces,
      // Nobody wants to wait ten minutes for the units of the dead.
      seconds: 1,
    });

    let kills = 0;

    for (let machine = 0; machine < 3; machine += 1) {
      all.start();
    }

    while ((await all.countWritten()).different < pieces * 0.8) {
      await sleep(200 + Math.random() * 300);

      if (all.kill()) {
        kills += 1;
      }

      all.start();
    }

    // Whoever is left does the rest, once the units of the dead are back.
    await all.waitForAll();

    const written = await all.countWritten();
    const { left, held } = await all.credits.state();

    await annotate(JSON.stringify({ kills, written }));

    expect(kills).toBeGreaterThan(3);
    expect(written.different).toBe(pieces);
    // Somebody died between the work and the charge. That work was done again, and the customer does not pay for it.
    expect(written.all).toBeGreaterThan(pieces);
    expect({ left, held }).toEqual({ left: 0, held: 0 });
    expect(await all.purse.check()).toEqual([]);

    await all.close();
  },
);
