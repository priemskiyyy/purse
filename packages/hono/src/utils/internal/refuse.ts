import type { Context } from "hono";
import type { NoWork } from "src/types/internal/NoWork";
import type { RefusalFor } from "src/types/internal/RefusalFor";
import type { RefusalStatus } from "src/types/internal/RefusalStatus";
import type { Refused } from "src/types/internal/Refused";
import type { Refusal } from "src/types/Refusal";
import { write } from "src/utils/internal/write";

const STATUS: RefusalStatus = {
  short: 402,
  over: 402,
  running: 409,
  already: 409,
};

/** Says no, with the status that belongs to it. */
export function refuse<Answer extends NoWork>(
  context: Context,
  unit: string,
  answer: Answer,
): Refused<RefusalFor<Answer>>;

export function refuse(context: Context, unit: string, answer: NoWork) {
  const refusal: Refusal = write({ ...answer, unit });

  return context.json(refusal, STATUS[refusal.status]);
}
