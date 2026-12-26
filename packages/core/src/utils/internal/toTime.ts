import { createInputError } from "src/utils/internal/createInputError";

/** Of the year 10000, which no ISO date can write. */
const LATEST = Date.UTC(10_000, 0, 1);

/** Code without types may forget an end, or give a text. */
const readTime = (date: unknown) => {
  if (date instanceof Date) {
    return date.getTime();
  }

  return Number.NaN;
};

export const toTime = (date: Date, what: string) => {
  const time = readTime(date);

  // Compared this way around, a date that is none is refused too.
  if (!(Math.abs(time) < LATEST)) {
    throw createInputError(
      `${what} is no date before the year 10000. What never ends is \`until: null\`.`,
    );
  }

  return time;
};
