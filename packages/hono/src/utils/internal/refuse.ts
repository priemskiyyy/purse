import type { Context } from "hono";
import type { NoWork } from "src/types/internal/NoWork";
import type { RefusalFor } from "src/types/internal/RefusalFor";
import type { RefusalStatus } from "src/types/internal/RefusalStatus";
import type { Refused } from "src/types/internal/Refused";
import { createRefusal } from "src/utils/internal/createRefusal";

const STATUS: RefusalStatus = {
  NOT_ENOUGH: 402,
  CAP_REACHED: 402,
  ALREADY_RUNNING: 409,
  ALREADY_DONE: 409,
};

/** Says no, with the status that belongs to it. */
export function refuse<Answer extends NoWork>(
  context: Context,
  unit: string,
  answer: Answer,
): Refused<RefusalFor<Answer>>;

export function refuse(context: Context, unit: string, answer: NoWork) {
  const refusal = createRefusal(unit, answer);

  return context.json(refusal, STATUS[refusal.code]);
}
