import type { Duration } from "@priemskiyyy/purse";
import type { Command } from "src/types/internal/Command";
import { CommandError } from "src/utils/internal/CommandError";

const isDuration = (text: string): text is Duration =>
  /^\d+(?:\.\d+)?(?:ms|[smhd])$/.test(text);

export const tidy: Command = {
  usage: "tidy 90d",
  about:
    "Forgets closed work that is older, and grants that ended and are empty. The log stays.",
  words: 1,
  flags: [],
  run: async ({ purse, words: [older = ""] }) => {
    if (!isDuration(older)) {
      throw new CommandError(`"${older}" is no age. Write 90d.`);
    }

    const forgotten = await purse.tidy(older);

    return {
      value: { forgotten },
      lines: [`${forgotten} forgotten. The log stays.`],
      isFine: true,
    };
  },
};
