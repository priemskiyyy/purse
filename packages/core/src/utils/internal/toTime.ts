import { createInputError } from "src/utils/internal/createInputError";

/** Of the year 10000, which no ISO date can write. */
const LATEST = Date.UTC(10_000, 0, 1);

/** Ten digits are the seconds of a day from 2001 to 2286. As milliseconds they are one between January 12 and April 26, 1970. */
const isSeconds = (moment: Date | number) =>
  typeof moment === "number" &&
  moment >= 1_000_000_000 &&
  moment < 10_000_000_000;

/** Code without types may forget an end, or give a text. */
const readTime = (moment: unknown) => {
  if (moment instanceof Date) {
    return moment.getTime();
  }

  if (typeof moment === "number") {
    // The databases take no parts of a millisecond.
    return Math.floor(moment);
  }

  return Number.NaN;
};

export const toTime = (moment: Date | number, what: string) => {
  // What somebody bought from a shop that counts in seconds would be over at once.
  if (isSeconds(moment)) {
    throw createInputError(
      `${what} is ${moment}, which looks like seconds. Multiply it by 1000, or write a \`Date\` if it is a day in 1970.`,
    );
  }

  const time = readTime(moment);

  // Compared this way around, a date that is none is refused too.
  if (!(Math.abs(time) < LATEST)) {
    throw createInputError(
      `${what} is no date before the year 10000. What never ends is \`until: null\`.`,
    );
  }

  return time;
};
