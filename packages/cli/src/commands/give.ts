import type { Command } from "src/types/internal/Command";
import { formatEnd } from "src/utils/internal/formatEnd";
import { readBalance } from "src/utils/internal/readBalance";
import { readCount } from "src/utils/internal/readCount";
import { readName } from "src/utils/internal/readName";
import { readUntil } from "src/utils/internal/readUntil";

export const give: Command = {
  usage:
    "give user:ada credits 100 --for support:42 [--until 30d or 2027-06-01]",
  about: "A present, once under its name. Without --until it never ends.",
  words: 3,
  flags: ["for", "until"],
  run: async ({ purse, words, flags }) => {
    const units = readCount(words[2]);
    const name = readName(flags);
    const until = readUntil(flags.until, Date.now());
    const balance = readBalance(purse, words);
    const given = await balance.give(units, { for: name, until });

    if (given.status === "already") {
      return {
        value: given,
        lines: ["that was given before, so nothing changed."],
        isFine: true,
      };
    }

    const { left } = given;
    const rest = left === "unlimited" ? "unlimited" : `${left} left`;

    return {
      value: given,
      lines: [`given, ${formatEnd(until)}: ${rest}.`],
      isFine: true,
    };
  },
};
