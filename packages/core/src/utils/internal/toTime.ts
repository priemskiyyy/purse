import { createInputError } from "src/utils/internal/createInputError";

/** Of the year 10000, which no ISO date can write. */
const LATEST = Date.UTC(10_000, 0, 1);

/** September 9, 2001. A smaller number is the seconds of a shop, or a duration without its beginning. */
const EARLIEST = 1_000_000_000_000;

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
  const time = readTime(moment);

  // Compared this way around, a date that is none is refused too.
  if (!(Math.abs(time) < LATEST)) {
    throw createInputError(
      `${what} is no date before the year 10000. What never ends is \`until: null\`.`,
    );
  }

  // What somebody bought would be over at once. Whoever writes a `Date` means that day.
  if (typeof moment === "number" && time < EARLIEST) {
    throw createInputError(
      `${what} is ${moment}, and as a date that is ${new Date(time).toISOString()}. For a duration write \`Date.now() + ${moment}\`, for seconds \`${moment} * 1_000\`, and for that very date a \`Date\`.`,
    );
  }

  return time;
};
