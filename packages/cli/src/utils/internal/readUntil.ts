import { CommandError } from "src/utils/internal/CommandError";

const LENGTHS = { m: 60_000, h: 3_600_000, d: 86_400_000 };

const isUnit = (text: string): text is keyof typeof LENGTHS =>
  Object.hasOwn(LENGTHS, text);

/** JavaScript reads `2027-02-31` as the 3rd of March. */
const isDay = (text: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return false;
  }

  const date = new Date(text);

  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
};

const readDate = (word: string, now: number) => {
  const [, count = "", unit = ""] = /^(\d+)([mhd])$/.exec(word) ?? [];

  if (isUnit(unit)) {
    return new Date(now + Number.parseInt(count, 10) * LENGTHS[unit]);
  }

  if (isDay(word)) {
    return new Date(word);
  }

  throw new CommandError(
    `"${word}" is no end. Write 30d, or a day such as 2027-06-01.`,
  );
};

/** When a present ends. `30d` is 30 days from now, `2027-06-01` is when this day begins in UTC, and no word is never. */
export const readUntil = (word: string | undefined, now: number) => {
  if (word === undefined) {
    return null;
  }

  const date = readDate(word, now);

  if (Number.isNaN(date.getTime()) || date.getTime() <= now) {
    throw new CommandError(`"${word}" is over already, or no time at all.`);
  }

  return date;
};
