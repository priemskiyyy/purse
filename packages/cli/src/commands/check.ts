import type { Command } from "src/types/internal/Command";

export const check: Command = {
  usage: "check",
  about: "Counts every account again. Ends with 1 when one is wrong.",
  words: 0,
  flags: [],
  run: async ({ purse }) => {
    const wrong = await purse.check();

    if (wrong.length === 0) {
      return { value: wrong, lines: ["Every account is right."], isFine: true };
    }

    return {
      value: wrong,
      lines: wrong.map(
        ({ owner: { type, id }, unit, log, there }) =>
          `${type}:${id} ${unit}: the log says ${log}, and ${there} are there.`,
      ),
      isFine: false,
    };
  },
};
