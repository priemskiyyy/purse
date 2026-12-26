import type { CrashPoint } from "src/crashes/CrashPoint";
import { GIFT, MINUTE, MOST, START, USED, WITHIN } from "src/crashes/prices";
import type { Scene } from "src/crashes/Scene";
import type { Sight } from "src/crashes/Sight";

type Send = Extract<Scene, { kind: "send" }>;
type Request = Send["request"];

/** What the books say about one request. */
type Work =
  | { kind: "new"; turn: 0 }
  | { kind: "held"; turn: number; due: number }
  /** Its time ran out, and nobody said why. */
  | { kind: "late"; turn: number }
  | { kind: "let go"; turn: number }
  | { kind: "paid"; turn: number; units: number };

/** A server as a story of its own. It says where it is, and may be left there. */
type Life = Generator<CrashPoint, object>;

const REQUESTS: Request[] = ["r1", "r2", "r3"];

/**
 * The same scenes told by hand, with nothing of the library. It is what docs/work.md promises when servers die:
 *
 * - Whoever got no answer sends the request again. It is paid once, or not at all.
 * - What a dead server held comes back when its time is over, and not before.
 * - A server that comes back too late is still paid, but only once, and only with what is there.
 */
export const tellScenes = (scenes: Scene[]): Sight[] => {
  const works: { [One in Request]: Work } = {
    r1: { kind: "new", turn: 0 },
    r2: { kind: "new", turn: 0 },
    r3: { kind: "new", turn: 0 },
  };

  const runs = { r1: 0, r2: 0, r3: 0 };
  const sleepers: Life[] = [];
  let minute = 0;

  const sum = (measure: (work: Work) => number) =>
    REQUESTS.reduce((units, request) => units + measure(works[request]), 0);

  const countHeld = () =>
    sum(({ kind }) => {
      if (kind === "held") {
        return MOST;
      }

      return 0;
    });

  const countPaid = () =>
    sum((work) => {
      if (work.kind === "paid") {
        return work.units;
      }

      return 0;
    });

  const countLeft = () => GIFT - countHeld() - countPaid();

  const pass = (minutes: number) => {
    minute += minutes;

    for (const request of REQUESTS) {
      const work = works[request];

      if (work.kind === "held" && work.due <= minute) {
        works[request] = { kind: "late", turn: work.turn };
      }
    }
  };

  /** Why there is nothing to do, or `null`. */
  const hold = ({ request, path }: Send) => {
    const work = works[request];
    const due = minute + WITHIN;

    if (work.kind === "paid") {
      return { status: "already", used: work.units };
    }

    if (work.kind === "held" && path === "spend") {
      return { status: "running", until: new Date(START + work.due * MINUTE) };
    }

    if (work.kind === "held") {
      works[request] = { ...work, due };

      return null;
    }

    // It is new, or it may begin again.
    work.kind satisfies "new" | "late" | "let go";

    const left = countLeft();

    if (left < MOST) {
      return { status: "short", left, missing: MOST - left };
    }

    works[request] = { kind: "held", turn: work.turn + 1, due };

    return null;
  };

  const letGo = (request: Request, turn: number) => {
    const { kind, turn: now } = works[request];

    if (kind !== "paid" && now === turn) {
      works[request] = { kind: "let go", turn };
    }
  };

  /** How much was paid for it in the end, by this server or another. `null` when somebody said that it did not happen. */
  const pay = (request: Request) => {
    const work = works[request];

    if (work.kind === "paid") {
      return work.units;
    }

    if (work.kind === "held") {
      works[request] = { kind: "paid", turn: work.turn, units: USED };

      return USED;
    }

    if (work.kind === "late") {
      const units = Math.min(USED, countLeft());

      works[request] = { kind: "paid", turn: work.turn, units };

      return units;
    }

    work.kind satisfies "new" | "let go";

    return null;
  };

  const live = function* (scene: Send): Life {
    const { request, path, works: isGood } = scene;

    yield "before the hold";

    const refused = hold(scene);
    const { turn } = works[request];

    yield "after the hold";

    if (refused !== null) {
      return refused;
    }

    runs[request] += 1;

    yield "in the work";

    if (!isGood && path === "job") {
      return { status: "threw" };
    }

    if (!isGood) {
      yield "before the end";
      letGo(request, turn);
      yield "after the end";

      return { status: "threw" };
    }

    yield "before the end";

    const used = pay(request);
    const seen = { left: countLeft(), warning: null };

    yield "after the end";

    const done = { status: "done", value: null };

    if (used !== null && path === "job") {
      return { status: "charged", used, lost: USED - used, ...seen };
    }

    if (used !== null) {
      return { ...done, used, lost: USED - used, ...seen };
    }

    if (path === "job") {
      return { status: "unknown" };
    }

    return { ...done, used: 0, lost: USED, ...seen, left: countLeft() };
  };

  /** Up to where the server stops, or to its end. */
  const go = (life: Life, stops: CrashPoint | null) => {
    let next = life.next();

    while (next.done !== true) {
      if (next.value === stops) {
        sleepers.push(life);

        return null;
      }

      next = life.next();
    }

    return next.value;
  };

  const play = (scene: Scene) => {
    if (scene.kind === "pass") {
      pass(scene.minutes);

      return null;
    }

    if (scene.kind === "wake") {
      const [life] = sleepers.splice(scene.which, 1);

      if (life === undefined) {
        return null;
      }

      return go(life, null);
    }

    return go(live(scene), scene.stops);
  };

  return scenes.map((scene) => ({
    answer: play(scene),
    left: countLeft(),
    held: countHeld(),
    runs: { ...runs },
  }));
};
