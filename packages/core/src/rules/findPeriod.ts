import { addMonths } from "src/rules/addMonths";
import { DAY } from "src/rules/day";
import type { Every } from "src/types/Every";
import { assertUnreachable } from "src/utils/internal/assertUnreachable";

/** Weeks are counted from here, and days may be. */
const MONDAY = Date.UTC(2000, 0, 3);

const FIRST = Date.UTC(2000, 0, 1);

const findPeriodOfDays = (size: number, now: number, from: number) => {
  const start = from + Math.floor((now - from) / size) * size;

  return { start, end: start + size };
};

const findPeriodOfMonths = (now: number, from: Date) => {
  const at = new Date(now);

  const months =
    (at.getUTCFullYear() - from.getUTCFullYear()) * 12 +
    at.getUTCMonth() -
    from.getUTCMonth();

  // On the 5th, a month that begins on the 12th is still the one before.
  const count = addMonths(from, months) > now ? months - 1 : months;

  return {
    start: addMonths(from, count),
    end: addMonths(from, count + 1),
  };
};

/** The period that `now` is in, in UTC, and counted from `since` where there is one. */
export const findPeriod = (every: Every, now: number, since: number | null) => {
  if (every === "day") {
    return findPeriodOfDays(DAY, now, since ?? MONDAY);
  }

  if (every === "week") {
    return findPeriodOfDays(7 * DAY, now, since ?? MONDAY);
  }

  if (every === "month") {
    return findPeriodOfMonths(now, new Date(since ?? FIRST));
  }

  return assertUnreachable(every);
};
