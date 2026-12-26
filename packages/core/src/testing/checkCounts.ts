import { createInputError } from "src/utils/internal/createInputError";

export const checkCounts = (counts: { [name: string]: number }) => {
  for (const [name, count] of Object.entries(counts)) {
    if (!Number.isSafeInteger(count) || count < 1) {
      throw createInputError(
        `\`${name}\` is a whole number from 1, and not ${count}.`,
      );
    }
  }
};
