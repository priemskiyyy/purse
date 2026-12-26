import { createInputError } from "src/utils/internal/createInputError";

/** An index of PostgreSQL takes about 2,700 bytes, and a character has up to four. */
const LONGEST = 500;

/** Refuses a text that a store could not keep, instead of changing it: two of them might become the same. */
export const checkText = (
  text: unknown,
  what: string,
  createError = createInputError,
) => {
  // A field that holds only a space is as empty, and would be the same one for everybody.
  if (typeof text !== "string" || text.trim() === "") {
    throw createError(`${what} has to be a text, and is empty.`);
  }

  if (text.length > LONGEST) {
    throw createError(
      `${what} has ${text.length} characters, and ${LONGEST} are the most.`,
    );
  }

  if (/[\0\p{Surrogate}]/u.test(text)) {
    throw createError(
      `${what} has a zero character or half of an emoji, which no database takes.`,
    );
  }
};
