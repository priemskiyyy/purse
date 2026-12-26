import type { Owner } from "@priemskiyyy/purse";
import { CommandError } from "src/utils/internal/CommandError";

/** `user:auth0|x:1` is the user `auth0|x:1`. */
export const readOwner = (word = ""): Owner => {
  const [, type, id] = /^([^:]+):([\s\S]+)$/.exec(word) ?? [];

  if (type === undefined || id === undefined) {
    throw new CommandError(`"${word}" is nobody. Say who, such as user:ada.`);
  }

  return { type, id };
};
