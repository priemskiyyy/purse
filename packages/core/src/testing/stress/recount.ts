import type { Balance } from "src/types/Balance";
import type { EntryKind } from "src/types/EntryKind";
import type { LogEntry } from "src/types/LogEntry";

const PAGE = 1_000;

/** What a line does to all that somebody has, held or not. */
const SIGNS = {
  give: 1,
  raise: 1,
  refund: 1,
  take: -1,
  charge: -1,
  end: -1,
  hold: 0,
  release: 0,
  late: 0,
} satisfies { [Kind in EntryKind]: number };

const readLog = async (credits: Pick<Balance, "log">) => {
  const entries: LogEntry[] = [];
  let page = await credits.log({ limit: PAGE });

  while (page.length > 0) {
    const { id: before = "" } = page.at(-1) ?? {};

    entries.push(...page);
    page = await credits.log({ limit: PAGE, before });

    const [next] = page;

    if (entries.some(({ id }) => id === next?.id)) {
      throw new Error(
        `Purse: \`log\` says line ${next?.id} twice, though only those before ${before} were asked for. \`testPurseStore\` says more about this store.`,
      );
    }
  }

  return entries;
};

const sum = (entries: LogEntry[]) =>
  entries.reduce((total, { kind, units }) => total + SIGNS[kind] * units, 0);

/** What is there and what was paid according to the log, without asking the balance. */
export const recount = async (credits: Pick<Balance, "log">) => {
  const entries = await readLog(credits);

  const paid = entries.filter(
    ({ kind }) => kind === "charge" || kind === "refund",
  );

  return { there: sum(entries), paid: 0 - sum(paid) };
};
