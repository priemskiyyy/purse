import { stress as run } from "@priemskiyyy/purse/testing";
import type { AttackRequest, StressReport } from "@priemskiyyy/purse/testing";
import type { Command } from "src/types/internal/Command";
import { CommandError } from "src/utils/internal/CommandError";
import { readBalance } from "src/utils/internal/readBalance";
import { readCount } from "src/utils/internal/readCount";

const DEFAULTS = { times: 1_000, atOnce: 10, customers: 10 };

const readCountOr = (word: string | undefined, other: number) => {
  if (word === undefined) {
    return other;
  }

  return readCount(word);
};

/** The least that an app does for work that costs something. */
const act = ({ credits, request, work }: AttackRequest<never>) =>
  credits.spend({ for: `stress:${request}`, most: 10 }, async () => ({
    used: await work(),
    value: null,
  }));

const tellBooks = ({ findings }: StressReport) => {
  if (findings.length === 0) {
    return ["Everybody paid for the work that they got, once."];
  }

  return findings.map((finding) => `Wrong: ${finding}.`);
};

export const stress: Command = {
  usage: "stress user credits --times 1000 --at-once 10 --customers 10 --yes",
  about:
    "Asks your database as many customers would, and says how fast it is and whether the books are right. It makes up its customers and forgets them. Not for the database that your customers use.",
  words: 2,
  flags: ["times", "at-once", "customers", "yes"],
  run: async ({ purse, words: [owner = "", unit = ""], flags }) => {
    if (flags.yes !== true) {
      throw new CommandError(
        "this writes to the database of your config, as fast as it can. Say --yes when it is one for tests.",
      );
    }

    readBalance(purse, [`${owner}:stress`, unit]);

    const times = readCountOr(flags.times, DEFAULTS.times);
    const customers = readCountOr(flags.customers, DEFAULTS.customers);

    const plan = {
      times,
      atOnce: readCountOr(flags["at-once"], DEFAULTS.atOnce),
      // `stress` makes up no more than that, and this is what is printed.
      customers: Math.min(customers, times),
    };

    const report = await run(act, { purse, owner, unit, ...plan });
    const { sent, seconds, perSecond, waited, problems } = report;

    return {
      value: { ...plan, ...report },
      lines: [
        `${sent} requests of ${plan.customers} customers, ${plan.atOnce} at once, in ${seconds} s: ${perSecond} a second.`,
        `Beside the work, 50 of 100 took ${waited.p50} ms at most, 95 took ${waited.p95} ms, and 99 took ${waited.p99} ms.`,
        ...tellBooks(report),
        ...problems.map(({ message, times }) => `${times} times: ${message}`),
      ],
      isFine: report.findings.length === 0 && problems.length === 0,
    };
  },
};
