import type { Balance, LogEntry } from "@priemskiyyy/purse";
import type { Command } from "src/types/internal/Command";
import { alignColumns } from "src/utils/internal/alignColumns";
import { formatMoment } from "src/utils/internal/formatMoment";
import { readBalance } from "src/utils/internal/readBalance";
import { readCount } from "src/utils/internal/readCount";

const PAGE = 50;
const LONGEST_PAGE = 1_000;

/** Reads page after page, because no store looks for a name in its log. */
const readAbout = async (balance: Balance, name: string) => {
  const found: LogEntry[] = [];
  let before: { before?: string } = {};

  for (;;) {
    const page = await balance.log({ limit: LONGEST_PAGE, ...before });
    const last = page.at(-1);

    found.push(...page.filter((entry) => entry.for === name));

    if (last === undefined || page.length < LONGEST_PAGE) {
      return found;
    }

    before = { before: last.id };
  }
};

const describe = (entries: LogEntry[]) =>
  alignColumns(
    entries.map(({ at, kind, units, for: name, id }) => [
      formatMoment(at),
      kind,
      `${units}`,
      name,
      `#${id}`,
    ]),
  );

export const log: Command = {
  usage: "log user:ada credits [--for draft:42] [--limit 50] [--before <id>]",
  about:
    "Everything that happened, or the story of one name. The newest first.",
  words: 2,
  flags: ["for", "limit", "before"],
  run: async ({ purse, words, flags }) => {
    const balance = readBalance(purse, words);

    if (flags.for !== undefined) {
      const found = await readAbout(balance, flags.for);

      if (found.length === 0) {
        return {
          value: found,
          isFine: false,
          lines: [`nothing happened under the name "${flags.for}".`],
        };
      }

      return { value: found, lines: describe(found), isFine: true };
    }

    const limit = flags.limit === undefined ? PAGE : readCount(flags.limit);

    const entries = await balance.log({
      limit,
      ...(flags.before !== undefined && { before: flags.before }),
    });

    const last = entries.at(-1);

    if (last === undefined) {
      return { value: entries, lines: ["nothing happened."], isFine: true };
    }

    const more =
      entries.length < limit ? [] : [`There may be more: --before ${last.id}`];

    return {
      value: entries,
      lines: [...describe(entries), ...more],
      isFine: true,
    };
  },
};
