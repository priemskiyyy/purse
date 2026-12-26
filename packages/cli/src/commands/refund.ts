import type { Refunded } from "@priemskiyyy/purse";
import type { Command } from "src/types/internal/Command";
import { assertUnreachable } from "src/utils/internal/assertUnreachable";
import { readBalance } from "src/utils/internal/readBalance";
import { readName } from "src/utils/internal/readName";

const describe = (refunded: Refunded) => {
  if (refunded.status === "unknown") {
    return "nothing was paid under that name.";
  }

  if (refunded.status === "already") {
    return "that was refunded before, so nothing changed.";
  }

  if (refunded.status === "refunded") {
    const { units, ended } = refunded;

    if (ended === 0) {
      return `${units} came back.`;
    }

    return `${units} came back. ${ended} had ended in the meantime.`;
  }

  return assertUnreachable(refunded);
};

export const refund: Command = {
  usage: "refund user:ada credits --for draft:42",
  about: "Work was paid, and was no good.",
  words: 2,
  flags: ["for"],
  run: async ({ purse, words, flags }) => {
    const name = readName(flags);
    const refunded = await readBalance(purse, words).refund({ for: name });

    return {
      value: refunded,
      lines: [describe(refunded)],
      isFine: refunded.status !== "unknown",
    };
  },
};
