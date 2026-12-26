import { createInputError } from "src/utils/internal/createInputError";

const UNITS = { ms: 1, s: 1_000, m: 60_000, h: 3_600_000, d: 86_400_000 };

/** A hundred years. Whoever needs more means forever. */
const LONGEST = 36_525 * UNITS.d;

const isUnit = (text: string): text is keyof typeof UNITS =>
  Object.hasOwn(UNITS, text);

/** Stores count whole milliseconds, and something that lasts none is over before it begins. */
export const toMilliseconds = (duration: string) => {
  const [, value = "", unit = ""] =
    /^(\d+(?:\.\d+)?)([a-z]+)$/.exec(duration) ?? [];

  if (!isUnit(unit)) {
    throw createInputError(
      `"${duration}" is no time. Write "10m", "2h" or "30d".`,
    );
  }

  const length = Math.round(Number.parseFloat(value) * UNITS[unit]);

  if (length < 1 || length > LONGEST) {
    throw createInputError(
      `"${duration}" is no time to work with. It has to be between a millisecond and a hundred years.`,
    );
  }

  return length;
};
