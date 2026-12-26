// The same rules, thought of in another way: every unit is a coin that lies somewhere. It is slow and simple, and shares no line with the rules, so that the two can be compared. Whoever changes a rule changes it here too, and thinks about it again.

type Coin = {
  grant: string;
  until: number;
  /** The first coin that was ever made has the lowest number. */
  number: number;
  lies: "free" | "gone" | { with: string; as: "held" | "spent" };
};

type Work = {
  most: number;
  due: number;
  state: "open" | "charged" | "released" | "late" | "refunded";
  used: number;
  lost: number;
  /** How often it was begun. */
  turn: number;
  begun: number;
  /** It began without a limit, so it has no coins and needs none. */
  isFree: boolean;
  cap: string | null;
};

export type Plan = { units: number | "unlimited"; until: number } | null;

/** The one that is lost first comes first, and then the one that was made first. */
const compareCoins = (one: Coin, other: Coin) =>
  one.until - other.until || one.number - other.number;

const isPlanned = (grant: string) => grant.startsWith("allow:");

type Beginning = {
  coins: Coin[];
  grants: { name: string; until: number }[];
  works: Map<string, Work>;
};

export const createModel = (
  { coins, grants, works }: Beginning = {
    coins: [],
    grants: [],
    works: new Map(),
  },
) => {
  const takenBack = new Set<string>();
  let hasNoLimit = false;

  const countMade = (name: string) =>
    coins.filter(({ grant }) => grant === name).length;

  const make = (grant: string, count: number, until: number) => {
    // Coins of one grant lie together, also when some of them were made later.
    const position = grants.findIndex(({ name }) => name === grant);
    const number = position < 0 ? grants.length : position;

    if (position < 0) {
      grants.push({ name: grant, until });
    }

    for (let one = 0; one < count; one += 1) {
      coins.push({ grant, until, number, lies: "free" });
    }
  };

  const listFree = () =>
    coins.filter(({ lies }) => lies === "free").toSorted(compareCoins);

  const listWith = (name: string, as: "held" | "spent") =>
    coins
      .filter(
        ({ lies }) =>
          typeof lies === "object" && lies.with === name && lies.as === as,
      )
      .toSorted(compareCoins);

  /** Puts a coin back. If its grant is over by now, it is lost on the way. */
  const putBack = (coin: Coin, now: number) => {
    const isLost = coin.until <= now || takenBack.has(coin.grant);

    coin.lies = isLost ? "gone" : "free";
  };

  /** The coins of a plan are made when somebody does something, and not before. */
  const makePlanned = (now: number, plan: Plan) => {
    hasNoLimit = plan?.units === "unlimited";

    if (plan === null || plan.units === "unlimited" || plan.until <= now) {
      return;
    }

    const { units, until } = plan;
    const name = `allow:${new Date(until).toISOString()}`;
    const made = countMade(name);

    if (made > 0) {
      make(name, Math.max(0, units - made), until);

      return;
    }

    // Whatever is still there a whole day after this plan has ended is another plan.
    const dayAfter = until + 24 * 60 * 60 * 1000;

    const isServed = grants.some((grant) => {
      if (!isPlanned(grant.name) || grant.until >= dayAfter) {
        return false;
      }

      return grant.until > now && countMade(grant.name) >= units;
    });

    if (!isServed) {
      make(name, units, until);
    }
  };

  /** What happens by itself at this moment, whether somebody looks or not. */
  const tick = (now: number) => {
    for (const [name, work] of works) {
      if (work.state === "open" && work.due <= now) {
        work.state = "late";
        listWith(name, "held").forEach((coin) => putBack(coin, now));
      }
    }

    for (const coin of coins) {
      if (coin.lies === "free" && coin.until <= now) {
        coin.lies = "gone";
      }
    }
  };

  const countCapped = (cap: string, since: number) => {
    let total = 0;

    for (const work of works.values()) {
      if (work.cap !== cap || work.begun < since) {
        continue;
      }

      if (work.state === "open") {
        total += work.most;
      }

      if (work.state === "charged") {
        total += work.used;
      }
    }

    return total;
  };

  return {
    tick,
    makePlanned,
    /** For what would be there if somebody did something now. */
    copy: () =>
      createModel({
        coins: coins.map((coin) => ({ ...coin })),
        grants: [...grants],
        works,
      }),
    look: () => ({
      left: listFree().length,
      held: Array.from(works.values())
        .filter(({ state }) => state === "open")
        .reduce((total, { most }) => total + most, 0),
      there: coins.filter(({ lies }) => {
        if (typeof lies === "object") {
          return lies.as === "held";
        }

        return lies === "free";
      }).length,
      grants: grants.flatMap(({ name }) => {
        const left = listFree().filter(({ grant }) => grant === name).length;

        if (left === 0) {
          return [];
        }

        return [{ name, left }];
      }),
    }),

    give: (name: string, units: number, until: number | null) => {
      if (grants.some((grant) => grant.name === name)) {
        return { status: "already" };
      }

      make(name, units, until ?? Number.MAX_VALUE);

      return { status: "given" };
    },

    take: (name: string) => {
      if (!grants.some((grant) => grant.name === name)) {
        return { status: "unknown" };
      }

      if (takenBack.has(name)) {
        return { status: "already" };
      }

      const mine = listFree().filter(({ grant }) => grant === name);

      takenBack.add(name);

      for (const coin of mine) {
        coin.lies = "gone";
      }

      return {
        status: "taken",
        units: mine.length,
        missing: countMade(name) - mine.length,
      };
    },

    hold: (
      name: string,
      {
        most,
        due,
        isAlone,
        cap = null,
      }: {
        most: number;
        due: number;
        isAlone: boolean;
        cap?: { name: string; units: number; since: number } | null;
      },
      now: number,
    ) => {
      const work = works.get(name);

      if (work?.state === "charged" || work?.state === "refunded") {
        return { status: "already", used: work.used };
      }

      if (work?.state === "open" && isAlone) {
        return { status: "running", until: new Date(work.due) };
      }

      if (work?.state === "open") {
        work.due = Math.max(work.due, due);

        return { status: "held", most: work.most, turn: work.turn };
      }

      const room =
        cap === null
          ? Number.MAX_VALUE
          : cap.units - countCapped(cap.name, cap.since);

      if (most > room) {
        return { status: "over", left: Math.max(room, 0) };
      }

      const free = listFree();

      if (!hasNoLimit && free.length < most) {
        return {
          status: "short",
          left: free.length,
          missing: most - free.length,
        };
      }

      if (!hasNoLimit) {
        for (const coin of free.slice(0, most)) {
          coin.lies = { with: name, as: "held" };
        }
      }

      const turn = (work?.turn ?? 0) + 1;

      works.set(name, {
        most,
        due,
        used: 0,
        lost: 0,
        state: "open",
        turn,
        isFree: hasNoLimit,
        begun: now,
        cap: cap?.name ?? null,
      });

      return { status: "held", most, turn };
    },

    charge: (name: string, used: number, now: number) => {
      const work = works.get(name);

      if (work === undefined || work.state === "released") {
        return { status: "unknown" };
      }

      if (work.state === "charged" || work.state === "refunded") {
        return { status: "charged", used: work.used, lost: work.lost };
      }

      const wanted = Math.min(used, work.most);
      const isLate = work.state === "late";
      const held = listWith(name, "held");
      // Late work asks for the plan of now, and needs no coins without a limit either.
      const isFreeNow = isLate && hasNoLimit;
      const isCounted = work.isFree || isFreeNow;
      const pool = isLate && !isCounted ? listFree() : held;
      const mine = pool.slice(0, wanted);

      for (const coin of mine) {
        coin.lies = { with: name, as: "spent" };
      }

      listWith(name, "held").forEach((coin) => putBack(coin, now));

      work.used = isCounted ? wanted : mine.length;
      work.lost = used - work.used;
      work.state = "charged";

      return { status: "charged", used: work.used, lost: work.lost };
    },

    release: (name: string, turn: number | null, now: number) => {
      const work = works.get(name);

      if (work === undefined) {
        return { status: "unknown" };
      }

      if (work.state === "charged" || work.state === "refunded") {
        return { status: "charged", used: work.used };
      }

      if (turn === null || turn === work.turn) {
        listWith(name, "held").forEach((coin) => putBack(coin, now));
        work.state = "released";
      }

      return { status: "released" };
    },

    refund: (name: string, now: number) => {
      const work = works.get(name);

      if (work?.state === "refunded") {
        return { status: "already" };
      }

      if (work?.state !== "charged") {
        return { status: "unknown" };
      }

      const mine = listWith(name, "spent");

      mine.forEach((coin) => putBack(coin, now));

      const ended = mine.filter(({ lies }) => lies === "gone").length;

      work.state = "refunded";
      work.lost = 0;

      return { status: "refunded", units: work.used - ended, ended };
    },
  };
};
