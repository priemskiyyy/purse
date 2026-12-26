import { attacks } from "src/testing/attacks";
import { checkCounts } from "src/testing/checkCounts";
import { pause } from "src/testing/pause";
import { startAttack } from "src/testing/startAttack";
import { WORK_COST } from "src/testing/workCost";
import type { AttackOptions } from "src/types/AttackOptions";
import type { AttackRequest } from "src/types/AttackRequest";
import type { Finding } from "src/types/Finding";

/**
 * Does to your code what customers, networks and servers will do to it: double clicks, a request that is sent again, a model that is down, a server that dies. Says what went wrong, in words. Empty is good.
 *
 * @example
 * ```ts
 * expect(
 *   await attack(({ credits, request, work }) =>
 *     writeDraft({ credits, request, model: work }),
 *   ),
 * ).toEqual([]);
 * ```
 */
export const attack = async (
  act: (request: AttackRequest) => Promise<unknown>,
  { cost = WORK_COST }: AttackOptions = {},
) => {
  checkCounts({ cost });

  const doWork = async () => {
    await pause();

    return cost;
  };

  const findings: Finding[] = [];

  for (const run of attacks) {
    const all = await run(
      ({ units, work = doWork }) => startAttack(act, { units, work }),
      cost,
    );

    const found = all.filter(([, isTrue]) => isTrue);

    findings.push(...found.map(([finding]) => finding));
  }

  return findings;
};
