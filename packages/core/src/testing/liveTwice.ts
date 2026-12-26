import { assertSame } from "src/testing/assertSame";
import { chooseAct } from "src/testing/chooseAct";
import { createPick } from "src/testing/createPick";
import { hideTimes } from "src/testing/hideTimes";
import type { Allowance } from "src/types/Allowance";
import type { Balance } from "src/types/Balance";
import type { LawKit } from "src/types/internal/LawKit";
import type { LawOwner } from "src/types/internal/LawOwner";
import type { Owner } from "src/types/Owner";
import type { Store } from "src/types/Store";
import { memory } from "src/utils/memory";
import { monthly } from "src/utils/monthly";
import { Purse } from "src/utils/Purse";

const STEPS = 60;

/** A store may be far away, and somebody waits for each question. So all of it is looked at only now and then. */
const LOOK_EVERY = 4;

/** Everything that somebody can see of a balance. */
const look = async (credits: Balance) => {
  const first = await credits.log({ limit: 5 });
  const { id: before = "0" } = first.at(-1) ?? {};
  const second = await credits.log({ limit: 5, before });

  return {
    state: await credits.state(),
    used: await credits.used({ last: "3.02d" }),
    log: [...first, ...second].map(({ id: _, ...line }) => line),
  };
};

/** Lives one random life in memory and in the store, and compares what both say after every step. */
export const liveTwice = async <Tx>(
  { store, purse, id, now, advance }: LawKit<Tx>,
  { seed, plan }: { seed: number; plan: { now: Allowance | null } },
) => {
  const pick = createPick(seed);
  const clock = { time: 0 };
  const inMemory = memory({ now: () => clock.time });
  const told: string[] = [];

  const open = (kept: Store) => new Purse({ ...purse.options, store: kept });

  const mine = open(inMemory);
  const theirs = open(store);

  const others: Owner<LawOwner>[] = [
    { type: "team", id },
    { type: "user", id: id.toUpperCase() },
    { type: "user", id: `${id}:1` },
  ];

  const plans = [null, monthly(20), monthly(40), monthly("unlimited")];

  const compare = async (
    about: string,
    ask: (of: typeof mine) => Promise<unknown>,
  ) => {
    told.push(about);

    const expected = hideTimes(await ask(mine));
    const actual = hideTimes(await ask(theirs));

    try {
      assertSame(actual, expected);
    } catch (error) {
      throw new Error(
        `This store and \`memory()\` say something else after: ${told.join(", ")}.`,
        { cause: error },
      );
    }
  };

  // A runner may run the same law again, and it has to be the same life.
  plan.now = null;

  for (let step = 0; step < STEPS; step += 1) {
    const time = await now();

    clock.time = time.getTime();

    // Mostly the same one, because only a long life meets what is rare.
    const owner = others[pick(4 * others.length)] ?? { type: "user", id };
    const { about, run } = chooseAct(pick, { now: clock.time, step });

    await compare(`${about} (${owner.type} ${owner.id})`, async (of) => {
      return run(of.for(owner).credits);
    });

    if (step % LOOK_EVERY === 0) {
      await compare("a look", (of) => look(of.for(owner).credits));
    }

    if (pick(12) === 0) {
      plan.now = plans[pick(plans.length)] ?? null;
      told.push("another plan");
    }

    if (pick(3) === 0) {
      const hours = pick(20) + 1;

      await advance(`${hours}h`);
      told.push(`${hours} hours`);
    }

    if (pick(15) === 0) {
      await compare("forget", (of) => of.forget(owner));
    }

    if (pick(12) === 0) {
      // What is younger than 35 days stays.
      const days = 30 + 10 * pick(2);

      await advance(`${days}d`);
      told.push(`${days} days`);
      clock.time = (await now()).getTime();
      await compare("tidy", async (of) => {
        await of.tidy("35d");
      });
    }
  }

  assertSame(await purse.check(), []);
};
