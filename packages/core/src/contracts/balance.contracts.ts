import type { Balance } from "src/types/Balance";
import type { MemoryTransaction } from "src/types/MemoryTransaction";
import { memory } from "src/utils/memory";
import { monthly } from "src/utils/monthly";
import { Purse } from "src/utils/Purse";
import type { Store } from "src/types/Store";

type Transaction = { query: (text: string) => Promise<void> };

/** Owners, units, purchases and transactions, and what the compiler says about a mistake. */
export const verifyBalance = async (
  store: Store<Transaction>,
  lonely: Store,
  tx: Transaction,
) => {
  const units = { credits: { allow: monthly(20), low: 5 }, exports: {} };
  const purse = new Purse({ owners: ["user", "team"], units, store });
  const { credits, exports } = purse.for({ type: "team", id: "acme" });

  await credits.give(100, { for: "purchase:1", until: null, tx });
  await credits.give(100, { for: "purchase:2", until: Date.now(), tx });
  await credits.take({ for: "purchase:1", tx });
  await exports.charge({ for: "run:1", used: 2, tx });

  credits satisfies Balance<Transaction>;

  // Who asks is known by type, so a new type of owner breaks the build.
  const planned = new Purse({
    owners: ["user", "team"],
    units: {
      credits: {
        allow: ({ type }) => monthly({ user: 20, team: 500 }[type]),
      },
    },
    store: memory(),
  });

  planned satisfies { options: { store: Store<MemoryTransaction> } };

  // @ts-expect-error without a name, a shop that tells it again gives it twice
  await credits.give(100, { until: null });

  // @ts-expect-error does it end, or not?
  await credits.give(100, { for: "purchase:1" });

  // @ts-expect-error a text may be in any time zone
  await credits.give(100, { for: "purchase:1", until: "2027-06-01" });

  // @ts-expect-error that is another client
  await credits.give(1, { for: "gift:1", until: null, tx: { undo: [] } });

  // @ts-expect-error a list has a beginning
  await credits.used({});

  // @ts-expect-error there is no such owner
  purse.for({ type: "org", id: "x" });

  // @ts-expect-error there is no such unit
  await purse.for({ type: "team", id: "x" }).credit.left();

  // @ts-expect-error nobody could have a balance
  const empty = new Purse({ owners: [], units, store });

  const odd = new Purse({
    owners: ["user"],
    // @ts-expect-error an allowance has a period or an end
    units: { credits: { allow: 20 } },
    store,
  });

  const wrong = new Purse({
    owners: ["user"],
    // @ts-expect-error a typo
    units: { credits: { alow: monthly(20) } },
    store,
  });

  const since = Date.now();
  const until = new Date();

  const moved = new Purse({
    owners: ["user"],
    units: { credits: { allow: monthly(20, { since }) } },
    store,
  });

  const mixed = new Purse({
    owners: ["user"],
    units: {
      credits: {
        // @ts-expect-error a period, or an end of its own
        allow: { units: 1, every: "day", until },
      },
    },
    store,
  });

  const alone = new Purse({ owners: ["user"], units, store: lonely });
  const { exports: counted } = alone.for({ type: "user", id: "x" });

  // @ts-expect-error this store takes no transaction
  await counted.take({ for: "gift:1", tx });

  return [empty, odd, wrong, moved, mixed];
};
