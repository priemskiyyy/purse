import type { Taken } from "@priemskiyyy/purse";
import type { Command } from "src/types/internal/Command";
import { assertUnreachable } from "src/utils/internal/assertUnreachable";
import { readBalance } from "src/utils/internal/readBalance";
import { readName } from "src/utils/internal/readName";

const describe = (taken: Taken) => {
  if (taken.status === "unknown") {
    return "nothing was given under that name.";
  }

  if (taken.status === "already") {
    return "that was taken before, so nothing changed.";
  }

  if (taken.status === "taken") {
    const { units, missing } = taken;

    if (missing === 0) {
      return `${units} taken.`;
    }

    return `${units} taken. ${missing} were spent, held or ended already.`;
  }

  return assertUnreachable(taken);
};

export const take: Command = {
  usage: "take user:ada credits --for purchase:1",
  about: "A purchase was paid back, or a present was a mistake.",
  words: 2,
  flags: ["for"],
  run: async ({ purse, words, flags }) => {
    const name = readName(flags);
    const taken = await readBalance(purse, words).take({ for: name });

    return {
      value: taken,
      lines: [describe(taken)],
      isFine: taken.status !== "unknown",
    };
  },
};
