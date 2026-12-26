import type { Every } from "src/types/Every";
import { createInputError } from "src/utils/internal/createInputError";

const KNOWN: { [Period in Every]: true } = {
  day: true,
  week: true,
  month: true,
};

/** An allowance or a cap may come out of a database, where no compiler looks. */
export const checkEvery = (every: Every) => {
  if (!Object.hasOwn(KNOWN, every)) {
    throw createInputError(
      `"${every}" is no period. Write "day", "week" or "month".`,
    );
  }
};
