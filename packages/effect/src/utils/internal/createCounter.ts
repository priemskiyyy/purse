import type { Cost } from "@priemskiyyy/purse";
import { PurseError } from "@priemskiyyy/purse";

/** Adds up what a stream used. A number that means nothing is refused where it is given, and not at the end. */
export const createCounter = (): Cost & { read: () => number } => {
  let used = 0;

  return {
    add: (units) => {
      if (!Number.isSafeInteger(units) || units < 0) {
        throw new PurseError({
          code: "INVALID_INPUT",
          message: `Purse: What was used is a whole number from 0 on, and not ${units}.`,
        });
      }

      used += units;
    },
    read: () => used,
  };
};
