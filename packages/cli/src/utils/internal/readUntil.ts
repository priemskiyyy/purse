import { is, ms } from "@priemskiyyy/noon";
import { CommandError } from "src/utils/internal/CommandError";

const readDate = (word: string, now: number) => {
  if (is.duration(word)) {
    return new Date(now + ms(word));
  }

  if (is.day(word)) {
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
