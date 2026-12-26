import type { Allowance, Balance, Cap, Name, Store } from "@priemskiyyy/purse";
import { memory, monthly, Purse } from "@priemskiyyy/purse";
import { postgres } from "@priemskiyyy/purse-postgres";
import type { Sql } from "postgres";
import { createPick } from "src/testing/createPick";

const HOUR = 3_600_000;
const START = Date.parse("2027-01-30T22:00:00Z");

const CAP: Cap = { name: "member:bob", units: 25, every: "day" };

type Act = {
  name: string;
  run: (credits: Balance) => Promise<unknown>;
};

const hideId = <Line extends { id: string }>({ id: _, ...line }: Line) => line;

/** One customer, twice: in memory and in PostgreSQL. The time is the same for both. */
export class Twin {
  #sql;
  #pick;
  #time = START;
  #plan: Allowance | null = null;
  #seed;

  constructor({ sql, seed }: { sql: Sql; seed: number }) {
    this.#sql = sql;
    this.#seed = seed;
    this.#pick = createPick(seed);
  }

  /** Something that may happen, chosen by chance. */
  #choose(): Act {
    const pick = this.#pick;
    const work: Name = `run:${pick(5)}`;
    const gift: Name = `gift:${pick(5)}`;
    const units = pick(30);
    const until = new Date(this.#time + (pick(40) + 1) * HOUR);
    const ends = pick(3) === 0 ? null : until;
    const isLow = pick(4) === 0;

    const acts: Act[] = [
      {
        name: `give ${units} for ${gift} until ${ends?.toISOString()}`,
        run: (credits) => credits.give(units, { for: gift, until: ends }),
      },
      {
        name: `hold ${units} for ${work}`,
        run: (credits) =>
          credits.hold({ for: work, most: units, within: "20h" }),
      },
      {
        name: `hold ${units} for ${work}, capped`,
        run: (credits) =>
          credits.hold({ for: work, most: units, within: "50h", cap: CAP }),
      },
      {
        name: `spend ${units} for ${work}`,
        run: (credits) =>
          credits.spend({ for: work, cost: units }, async () => gift),
      },
      {
        name: `charge ${units} for ${work}`,
        run: (credits) => credits.charge({ for: work, used: units }),
      },
      {
        name: `release ${work}`,
        run: (credits) => credits.release({ for: work }),
      },
      {
        name: `refund ${work}`,
        run: (credits) => credits.refund({ for: work }),
      },
      { name: `take ${gift}`, run: (credits) => credits.take({ for: gift }) },
      { name: "used", run: (credits) => credits.used({ last: "20d" }) },
      {
        name: "log",
        run: async (credits) => {
          const page = await credits.log({ limit: isLow ? 3 : 50 });

          return page.map(hideId);
        },
      },
    ];

    const act = acts[pick(acts.length)];

    if (act === undefined) {
      throw new Error("There is always something to do");
    }

    return act;
  }

  #changePlan() {
    const plans: (Allowance | null)[] = [
      null,
      monthly(20),
      monthly(40),
      monthly("unlimited"),
      { units: 30, until: new Date(this.#time + 100 * HOUR) },
    ];

    this.#plan = plans[this.#pick(plans.length)] ?? null;
  }

  async #wait() {
    this.#time += this.#pick(30) * HOUR + this.#pick(1_000);
    await this.#sql`update clock.frozen set time = ${this.#time}`;
  }

  /** Lives so many steps in both, and says after each of them what both said. */
  async *live(steps: number) {
    const units = { credits: { allow: () => this.#plan, low: 5 } };

    const stores: Store[] = [
      memory({ now: () => this.#time }),
      postgres({ sql: this.#sql }),
    ];

    await this.#wait();

    for (let step = 0; step < steps; step += 1) {
      const chance = this.#pick(12);

      if (chance === 0) {
        this.#changePlan();
      }

      if (chance > 8) {
        await this.#wait();
      }

      const act = this.#choose();
      const isTidied = this.#pick(20) === 0;
      const answers: unknown[] = [];

      for (const store of stores) {
        const purse = new Purse({ owners: ["user"], units, store });
        const { credits } = purse.for({ type: "user", id: `u${this.#seed}` });

        answers.push({
          answer: await act.run(credits),
          state: await credits.state(),
          gone: isTidied ? await store.tidy(60 * HOUR) : null,
        });
      }

      yield { name: act.name, answers };
    }
  }
}
