import { PurseError } from "src/utils/PurseError";

export const createInputError = (message: string) =>
  new PurseError({ code: "INVALID_INPUT", message: `Purse: ${message}` });
