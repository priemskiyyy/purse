import { charge } from "src/rules/charge";
import { DAY } from "src/rules/day";
import { give } from "src/rules/give";
import { hold } from "src/rules/hold";
import { refund } from "src/rules/refund";
import { release } from "src/rules/release";
import { take } from "src/rules/take";
import { countTaken, findStart } from "src/rules/World";
import type { Command, PlanEnd } from "src/rules/World";

const TICK = 10 * DAY;

/** A time that several commands of one life may share. */
const endOfNext = (now: number, ticks: number) =>
  (Math.floor(now / TICK) + ticks) * TICK;

const giveOne = (
  name: string,
  units: number,
  ticks: number | null,
): Command => {
  const getUntil = (now: number) => {
    if (ticks === null) {
      return null;
    }

    return endOfNext(now, ticks);
  };

  return {
    name: `give ${name} ${units}${ticks === null ? "" : ", ends"}`,
    kind: "change",
    rules: ({ account, now }) =>
      give(account, { for: name, units, until: getUntil(now) }),
    model: (model, { now }) => model.give(name, units, getUntil(now)),
  };
};

const holdOne = (
  name: string,
  { most, isAlone, cap }: { most: number; isAlone: boolean; cap?: number },
): Command => {
  // "w" is slow work, and "v" is quick.
  const within = name === "w" ? 2 * TICK : TICK;

  return {
    name: `${isAlone ? "spend" : "hold"} ${name} ${most}${cap === undefined ? "" : `, at most ${cap}`}`,
    kind: "change",
    rules: ({ account, now, isUnlimited }) =>
      hold(
        account,
        {
          for: name,
          most,
          due: now + within,
          isAlone,
          isUnlimited,
          cap:
            cap === undefined
              ? null
              : {
                  name: "c",
                  units: cap,
                  taken: countTaken(account, "c", now),
                },
        },
        now,
      ),
    model: (model, { now }) =>
      model.hold(
        name,
        {
          most,
          due: now + within,
          isAlone,
          cap:
            cap === undefined
              ? null
              : { name: "c", units: cap, since: findStart(now) },
        },
        now,
      ),
  };
};

const chargeOne = (name: string, used: number): Command => ({
  name: `charge ${name} ${used}`,
  kind: "change",
  rules: ({ account, now, isUnlimited }) =>
    charge(account, { for: name, used, isUnlimited }, now),
  model: (model, { now }) => model.charge(name, used, now),
});

const takeOne = (name: string): Command => ({
  name: `take ${name}`,
  kind: "change",
  rules: ({ account }) => take(account, { for: name }),
  model: (model) => model.take(name),
});

const releaseOne: Command = {
  name: "release w",
  kind: "change",
  rules: ({ account, now }) => release(account, { for: "w", turn: null }, now),
  model: (model, { now }) => model.release("w", null, now),
};

/** It was so slow that somebody else may have the work by now. */
const releaseFirst: Command = {
  name: "the first server lets w go",
  kind: "change",
  rules: ({ account, now, firstTurn }) =>
    release(account, { for: "w", turn: firstTurn ?? -1 }, now),
  model: (model, { now, firstTurn }) =>
    model.release("w", firstTurn ?? -1, now),
};

const refundOne: Command = {
  name: "refund w",
  kind: "change",
  rules: ({ account, now }) => refund(account, { for: "w" }, now),
  model: (model, { now }) => model.refund("w", now),
};

const wait: Command = { name: "time passes", kind: "wait", time: TICK };

const plan = (
  units: number | "unlimited" | null,
  ends: PlanEnd = "with the period",
): Command => ({
  name: `a plan of ${units ?? "nothing"}, ends ${ends}`,
  kind: "plan",
  units,
  ends,
});

/** What was bought and given, and work. */
export const PURCHASES: Command[] = [
  giveOne("a", 2, null),
  giveOne("b", 2, 2),
  // It never ends either, so only its age says that it is spent after "a".
  giveOne("c", 1, null),
  holdOne("w", { most: 1, isAlone: false }),
  holdOne("w", { most: 3, isAlone: true }),
  holdOne("v", { most: 2, isAlone: false }),
  chargeOne("w", 1),
  chargeOne("w", 4),
  chargeOne("v", 1),
  releaseOne,
  takeOne("a"),
  takeOne("b"),
  refundOne,
  wait,
];

/** What plans give, caps, work without a limit, and a server that is too slow. */
export const PLANS: Command[] = [
  plan(2),
  plan(4),
  plan(2, "soon"),
  plan(2, "later with every question"),
  plan(2, "later with every question, by a slower clock"),
  plan("unlimited"),
  plan(null),
  giveOne("a", 2, null),
  holdOne("w", { most: 2, isAlone: true, cap: 3 }),
  holdOne("v", { most: 2, isAlone: false, cap: 3 }),
  chargeOne("w", 1),
  chargeOne("v", 3),
  releaseFirst,
  refundOne,
  wait,
];
