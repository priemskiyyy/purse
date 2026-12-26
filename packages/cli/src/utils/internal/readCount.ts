import { CommandError } from "src/utils/internal/CommandError";

/** A whole number from 1. `1e3`, `1.5` and `1,000` could mean something else to whoever typed them. */
export const readCount = (word = "") => {
  const count = Number.parseInt(word, 10);

  if (!/^[1-9]\d*$/.test(word) || !Number.isSafeInteger(count)) {
    throw new CommandError(`"${word}" is no whole number from 1 on.`);
  }

  return count;
};
