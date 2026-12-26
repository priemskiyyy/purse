import { checkCounts } from "src/testing/checkCounts";
import { createSend } from "src/testing/stress/createSend";
import { judge } from "src/testing/stress/judge";
import { listProblems } from "src/testing/stress/listProblems";
import { live } from "src/testing/stress/live";
import { openCustomer } from "src/testing/stress/openCustomer";
import { percentile } from "src/testing/stress/percentile";
import { runAtOnce } from "src/testing/stress/runAtOnce";
import { tellStories } from "src/testing/stress/tellStories";
import { WORK_COST } from "src/testing/workCost";
import type { AttackRequest } from "src/types/AttackRequest";
import type { StressCustomer } from "src/types/internal/StressCustomer";
import type { StressFinding } from "src/types/StressFinding";
import type { StressOptions } from "src/types/StressOptions";
import type { StressReport } from "src/types/StressReport";

const SECOND = 1_000;

/**
 * Lets many customers ask your code at the same time, on your own store, with double clicks, retries and a model that breaks. Then it compares what everybody paid with the work that was done, and says how fast it was.
 *
 * It makes up its customers and forgets them at the end. Give it a database for tests all the same.
 *
 * @example
 * ```ts
 * const { findings, problems, perSecond } = await stress(
 *   ({ credits, request, work }) =>
 *     writeDraft({ credits, request, model: work }),
 *   { purse, owner: "user", unit: "credits", times: 10_000, atOnce: 50 },
 * );
 * ```
 */
export const stress = async <Type extends string, Unit extends string, Tx>(
  act: (request: AttackRequest<Tx>) => Promise<unknown>,
  {
    purse,
    owner,
    unit,
    times = 1_000,
    atOnce = 10,
    customers = 10,
    seed = 1,
    cost = WORK_COST,
  }: StressOptions<Type, Unit, Tx>,
): Promise<StressReport> => {
  checkCounts({ times, atOnce, customers, seed, cost });

  const run = crypto.randomUUID();

  // Nobody is made up who would ask for nothing.
  const people = Array.from(
    { length: Math.min(customers, times) },
    (_, index) => ({
      index,
      owner: { type: owner, id: `purse-stress:${run}:${index}` },
    }),
  );

  const { send, waits, messages } = createSend(act, cost);
  const shops = new Map<number, StressCustomer<Tx>>();
  const found = new Set<StressFinding>();

  try {
    await runAtOnce(people, atOnce, async ({ index, owner: person }) => {
      const { [unit]: credits } = purse.for(person);

      shops.set(
        index,
        await openCustomer(credits, {
          index,
          requests: times / customers,
          cost,
        }),
      );
    });

    const stories = tellStories(times, { run, customers, seed });
    const begun = performance.now();

    await runAtOnce(stories, atOnce, async (story) => {
      const shop = shops.get(story.customer);

      if (shop !== undefined) {
        await live(story, ({ isBroken }) =>
          send(shop, { request: story.request, isBroken }),
        );
      }
    });

    const seconds = (performance.now() - begun) / SECOND;

    await runAtOnce([...shops.values()], atOnce, async (shop) => {
      for (const [finding, isTrue] of await judge(shop, cost)) {
        if (isTrue) {
          found.add(finding);
        }
      }
    });

    const sorted = waits.toSorted((one, other) => one - other);
    const runs = [...shops.values()].map((shop) => shop.runs.size);

    return {
      findings: [...found],
      problems: listProblems(messages),
      sent: waits.length,
      worked: runs.reduce((total, count) => total + count, 0),
      seconds: Math.round(seconds * 100) / 100,
      perSecond: Math.round(waits.length / seconds),
      waited: {
        p50: percentile(sorted, 50),
        p95: percentile(sorted, 95),
        p99: percentile(sorted, 99),
      },
    };
  } finally {
    await runAtOnce(people, atOnce, ({ owner: person }) =>
      purse.forget(person),
    );
  }
};
