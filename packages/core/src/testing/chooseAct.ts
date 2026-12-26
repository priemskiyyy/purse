import type { createPick } from "src/testing/createPick";
import type { Balance } from "src/types/Balance";
import type { Cap } from "src/types/Cap";
import type { Duration } from "src/types/Duration";
import type { Name } from "src/types/Name";

type Act = { about: string; run: (credits: Balance) => Promise<unknown> };

/** Some of them are the same for a database that does not look closely. */
const IDS = ["1", "a:b", "ab", "aB"];

const HOUR = 3_600_000;

/** How long work may take, for each step a second longer. So two never end together: the clock of a store and that of `memory()` are not the same to the millisecond, and might not agree about which one was first. */
const giveTime = (hours: number, step: number): Duration =>
  `${hours * HOUR + step * 1_000}ms`;

const cap: Cap = { name: "member:bob", units: 25, every: "day" };

/** One thing that may happen, chosen by chance. Nothing ends at a full hour, because the clock moves by whole ones. */
export const chooseAct = (
  pick: ReturnType<typeof createPick>,
  { now, step }: { now: number; step: number },
) => {
  const id = IDS[pick(IDS.length)] ?? "1";
  const work: Name = `run:${id}`;
  const gift: Name = `gift:${id}`;
  const units = pick(30);
  const end = new Date(now + (pick(40) + 0.25) * HOUR);
  const until = pick(3) === 0 ? null : end;

  const acts: Act[] = [
    {
      about: `give ${units} for ${gift}`,
      run: (credits) => credits.give(units, { for: gift, until }),
    },
    {
      about: `hold ${units} for ${work}`,
      run: (credits) =>
        credits.hold({ for: work, most: units, within: giveTime(20.5, step) }),
    },
    {
      about: `hold ${units} for ${work} under a cap`,
      run: (credits) =>
        credits.hold({
          for: work,
          most: units,
          within: giveTime(50.5, step),
          cap,
        }),
    },
    {
      about: `spend ${units} for ${work}`,
      run: (credits) =>
        credits.spend({ for: work, cost: units }, async () => gift),
    },
    {
      about: `charge ${units} for ${work}`,
      run: (credits) => credits.charge({ for: work, used: units }),
    },
    {
      about: `release ${work}`,
      run: (credits) => credits.release({ for: work }),
    },
    {
      about: `refund ${work}`,
      run: (credits) => credits.refund({ for: work }),
    },
    { about: `take ${gift}`, run: (credits) => credits.take({ for: gift }) },
  ];

  const act = acts[pick(acts.length)];

  if (act === undefined) {
    throw new Error("There is always something to do.");
  }

  return act;
};
