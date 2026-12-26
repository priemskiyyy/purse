import { arrive } from "src/rules/arrive";
import { countCapped } from "src/rules/countCapped";
import { countHeld } from "src/rules/countHeld";
import { createModel, type Plan } from "src/rules/createModel";
import { DAY } from "src/rules/day";
import { emptyAccount } from "src/rules/emptyAccount";
import { standing } from "src/rules/standing";
import { sumLeft } from "src/rules/sumLeft";
import type { Account } from "src/types/Account";
import type { AllowanceRule } from "src/types/internal/AllowanceRule";
import type { Step } from "src/types/Step";

const PERIOD = 30 * DAY;

const SOON = 10 * DAY;

/** How far behind the slower of two servers is. */
const BEHIND = DAY / 4;

/** When a plan ends, for somebody who asks now. */
const ENDS = {
  "with the period": (now: number) => (Math.floor(now / PERIOD) + 1) * PERIOD,
  soon: (now: number) => (Math.floor(now / SOON) + 1) * SOON,
  "later with every question": (now: number) => now + 25 * DAY,
  "later with every question, by a slower clock": (now: number) =>
    now + 25 * DAY - BEHIND,
};

export type PlanEnd = keyof typeof ENDS;

type Situation = {
  account: Account;
  now: number;
  isUnlimited: boolean;
  /** Whose turn it was when the first server began. */
  firstTurn: number | null;
};

export type Command =
  | { name: string; kind: "wait"; time: number }
  | {
      name: string;
      kind: "plan";
      units: number | "unlimited" | null;
      ends: PlanEnd;
    }
  | {
      name: string;
      kind: "change";
      rules: (situation: Situation) => Step<unknown>;
      model: (
        model: ReturnType<typeof createModel>,
        situation: { now: number; firstTurn: number | null },
      ) => unknown;
    };

const print = (value: unknown) => JSON.stringify(value);

const describe = (account: Account) => ({
  left: sumLeft(account),
  held: countHeld(account),
  there: standing(account),
  grants: account.grants
    .filter(({ left }) => left > 0)
    .toSorted((one, other) => one.order - other.order)
    .map(({ for: name, left }) => ({ name, left })),
});

/** One life, told to the rules and to the model. They have to say the same after every step, and the log has to add up. */
export class World {
  #model = createModel();
  #account = emptyAccount;
  #now = 0;
  #written = 0;
  #plan: { units: number | "unlimited"; ends: PlanEnd } | null = null;
  #firstTurn: number | null = null;

  run = (command: Command) => {
    if (command.kind === "wait") {
      this.#now += command.time;
    }

    if (command.kind === "plan") {
      this.#plan =
        command.units === null
          ? null
          : { units: command.units, ends: command.ends };
    }

    const plan = this.#getPlan();

    this.#model.tick(this.#now);

    const arrived = arrive(this.#account, this.#toRule(plan), this.#now);

    // Nobody wrote anything. The next change has to find the same by itself.
    if (command.kind !== "change") {
      const copy = this.#model.copy();

      copy.makePlanned(this.#now, plan);
      this.#compare(command.name, copy, arrived, null);

      return;
    }

    this.#model.makePlanned(this.#now, plan);

    const step = command.rules({
      account: arrived.account,
      now: this.#now,
      isUnlimited: plan?.units === "unlimited",
      firstTurn: this.#firstTurn,
    });

    const expected = command.model(this.#model, {
      now: this.#now,
      firstTurn: this.#firstTurn,
    });

    const next = { ...step, entries: [...arrived.entries, ...step.entries] };

    this.#compare(command.name, this.#model, next, expected);
    this.#account = next.account;
    this.#written += next.entries.reduce((sum, { change }) => sum + change, 0);
    this.#rememberTurn();
  };

  /** The server that begins "w" first is the slow one. */
  #rememberTurn = () => {
    const held = this.#account.holds.find((hold) => hold.for === "w");

    this.#firstTurn = this.#firstTurn ?? held?.turn ?? null;
  };

  #getPlan = (): Plan => {
    if (this.#plan === null) {
      return null;
    }

    const { units, ends } = this.#plan;
    const findEnd = ENDS[ends];

    return { units, until: findEnd(this.#now) };
  };

  #toRule = (plan: Plan): AllowanceRule | null => {
    if (plan === null) {
      return null;
    }

    return { kind: "until", ...plan };
  };

  #compare = (
    name: string,
    other: ReturnType<typeof createModel>,
    { account, entries, answer }: Step<unknown>,
    expected: unknown,
  ) => {
    const rules = print([answer, describe(account)]);
    const model = print([expected, other.look()]);

    if (rules !== model) {
      throw new Error(`"${name}"\n  rules ${rules}\n  model ${model}`);
    }

    const written = entries.reduce(
      (sum, { change }) => sum + change,
      this.#written,
    );

    if (written !== standing(account)) {
      throw new Error(
        `"${name}": the log says ${written}, and ${standing(account)} are there`,
      );
    }

    const wrong = account.grants.find(({ left, units, isTaken }) => {
      if (isTaken) {
        return left !== 0;
      }

      return left < 0 || left > units;
    });

    if (wrong !== undefined) {
      throw new Error(`"${name}": there is no such grant: ${print(wrong)}`);
    }
  };
}

/** What the store counts for a cap in the period of now. */
export const countTaken = (account: Account, name: string, now: number) =>
  countCapped(account.holds, { name, since: findStart(now) }, now);

export const findStart = (now: number) => Math.floor(now / PERIOD) * PERIOD;
