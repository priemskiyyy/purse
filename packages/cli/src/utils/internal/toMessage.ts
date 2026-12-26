import { CommandError } from "src/utils/internal/CommandError";
import { toLine } from "src/utils/internal/toLine";

/** When no address of a host answers, the error has an empty message, and only its code says what happened. */
const readError = (error: Error) => {
  if (error.message !== "") {
    return error.message;
  }

  if ("code" in error) {
    return String(error.code);
  }

  return error.name;
};

/** What went wrong. Drizzle and `fetch` say only that they failed, so what caused it is said too. */
export const toMessage = (error: unknown): string => {
  if (!(error instanceof Error)) {
    return String(error);
  }

  const message = readError(error);

  // The command has said its own causes already.
  if (error instanceof CommandError || !(error.cause instanceof Error)) {
    return message;
  }

  return `${toLine(message)}: ${toMessage(error.cause)}`;
};
