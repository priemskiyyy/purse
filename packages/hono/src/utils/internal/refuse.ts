import type { Context } from "hono";
import type { NoWork } from "src/types/internal/NoWork";
import type { RefusalFor } from "src/types/internal/RefusalFor";
import type { Refused } from "src/types/internal/Refused";
import type { Refusal } from "src/types/Refusal";
import { write } from "src/utils/internal/write";

const findStatus = ({ status }: NoWork) => {
  if (status === "short" || status === "over") {
    return 402;
  }

  if (status === "running" || status === "already") {
    return 409;
  }

  const unknown: never = status;

  // Without a status of its own, Hono would answer 200.
  throw new Error(`Purse: "${String(unknown)}" is no refusal.`);
};

/** Says no, with the status that belongs to it. */
export function refuse<Answer extends NoWork>(
  context: Context,
  unit: string,
  answer: Answer,
): Refused<RefusalFor<Answer>>;

export function refuse(context: Context, unit: string, answer: NoWork) {
  const refusal: Refusal = write({ ...answer, unit });

  return context.json(refusal, findStatus(answer));
}
