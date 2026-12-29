import { countCapped } from "src/rules/countCapped";
import { emptyAccount } from "src/rules/emptyAccount";
import { listOpen } from "src/rules/listOpen";
import { standing } from "src/rules/standing";
import type { Account } from "src/types/Account";
import type { MemoryRow } from "src/types/internal/MemoryRow";
import type { MemoryTransaction } from "src/types/MemoryTransaction";
import type { Need } from "src/types/Need";
import type { Place } from "src/types/Place";
import type { Seen } from "src/types/Seen";
import type { Store } from "src/types/Store";
import { countUsed } from "src/utils/internal/countUsed";

const toKey = ({ owner: { type, id }, unit }: Place) =>
  JSON.stringify([type, id, unit]);

/** Without old work that is closed, and without old empty grants that no open work took units from. */
const forgetOld = (account: Account, before: number): Account => {
  const needed = new Set(
    listOpen(account).flatMap(({ parts }) => parts.map(({ grant }) => grant)),
  );

  return {
    ...account,
    holds: account.holds.filter(
      ({ closed, touched }) => closed === null || touched >= before,
    ),
    grants: account.grants.filter(
      ({ for: name, left, until }) =>
        left > 0 || until === null || until >= before || needed.has(name),
    ),
  };
};

/**
 * For tests and first tries. Everything is gone when the process ends. `now` is a clock of your own, in milliseconds.
 *
 * @example
 * ```ts
 * const purse = new Purse({
 *   owners: ["user"],
 *   units: { credits: { allow: monthly(20) } },
 *   store: memory(),
 * });
 * ```
 */
export const memory = ({
  now = Date.now,
}: { now?: () => number } = {}): Store<MemoryTransaction> => {
  const rows = new Map<string, MemoryRow>();
  let lines = 0;

  const see = (place: Place, need: (now: number) => Need): Seen => {
    const at = now();
    const { cap } = need(at);
    const { account = emptyAccount } = rows.get(toKey(place)) ?? {};

    if (cap === null) {
      return { account, now: at, capped: 0 };
    }

    return { account, now: at, capped: countCapped(account.holds, cap, at) };
  };

  /** Runs when the transaction fails. Memory has no lock that could make others wait for its end. */
  const undo = (
    key: string,
    { before, after }: { before: MemoryRow | undefined; after: MemoryRow },
  ) => {
    if (rows.get(key) !== after) {
      throw new Error(
        `Purse: ${key} was changed by somebody else while a transaction in memory was open, so it cannot be rolled back. A database would have made one of them wait.`,
      );
    }

    if (before === undefined) {
      rows.delete(key);

      return;
    }

    rows.set(key, before);
  };

  return {
    change: async (place, need, run, tx) => {
      const seen = see(place, need);
      const { account, entries, answer } = run(seen);
      const key = toKey(place);
      const before = rows.get(key);

      const written = entries.map((entry) => {
        lines += 1;

        return { ...entry, id: `${lines}`, at: seen.now };
      });

      const after = {
        place,
        account,
        log: [...(before?.log ?? []), ...written],
      };

      rows.set(key, after);
      tx?.undo.push(() => {
        undo(key, { before, after });
      });

      return answer;
    },

    look: async (place, need, run) => run(see(place, need)),

    log: async (place, { limit, before }) => {
      const { log = [] } = rows.get(toKey(place)) ?? {};
      const end = before === null ? Infinity : Number.parseInt(before, 10);

      return log
        .filter(({ id }) => Number.parseInt(id, 10) < end)
        .slice(-limit)
        .toReversed()
        .map(({ id, kind, for: name, units, at }) => ({
          id,
          kind,
          for: name,
          units,
          at: new Date(at),
        }));
    },

    used: async (place, last) => {
      const { log = [] } = rows.get(toKey(place)) ?? {};

      return countUsed(log, now() - last);
    },

    audit: async () =>
      Array.from(rows.values()).flatMap(({ place, account, log }) => {
        const written = log.reduce((sum, { change }) => sum + change, 0);
        const there = standing(account);

        if (written === there) {
          return [];
        }

        return [{ ...place, log: written, there }];
      }),

    tidy: async (older) => {
      const before = now() - older;
      let gone = 0;

      for (const [key, row] of rows) {
        const account = forgetOld(row.account, before);

        gone += row.account.holds.length - account.holds.length;
        gone += row.account.grants.length - account.grants.length;
        rows.set(key, { ...row, account });
      }

      return gone;
    },

    forget: async (owner) => {
      for (const [key, { place }] of rows) {
        if (place.owner.type === owner.type && place.owner.id === owner.id) {
          rows.delete(key);
        }
      }
    },
  };
};
