import type { MemoryRow } from "src/types/internal/MemoryRow";
import type { Used } from "src/types/Used";

const DAY_LENGTH = "2027-01-10".length;

const compareUsed = (one: Used, other: Used) => {
  const first = `${one.day} ${one.kind}`;
  const second = `${other.day} ${other.kind}`;

  if (first < second) {
    return -1;
  }

  return 1;
};

/** What was charged since then and not refunded later, by day and by kind. */
export const countUsed = (log: MemoryRow["log"], since: number) => {
  const days = new Map<string, Used>();
  const refunded = new Set<string>();

  // Backwards, so a refund is seen before the charge that it takes back.
  for (const { kind, for: name, units, at } of log.toReversed()) {
    if (kind === "refund") {
      refunded.add(name);
    }

    if (kind !== "charge" || refunded.delete(name)) {
      continue;
    }

    if (at < since || units === 0) {
      continue;
    }

    const day = new Date(at).toISOString().slice(0, DAY_LENGTH);
    const work = name.slice(0, name.indexOf(":"));
    const key = `${day} ${work}`;
    const known = days.get(key) ?? { day, kind: work, units: 0 };

    days.set(key, { ...known, units: known.units + units });
  }

  return Array.from(days.values()).toSorted(compareUsed);
};
