import type { Already, Over, Running, Short } from "@priemskiyyy/purse";
import { AlreadyDone } from "src/errors/AlreadyDone";
import { AlreadyRunning } from "src/errors/AlreadyRunning";
import { CapReached } from "src/errors/CapReached";
import { NotEnough } from "src/errors/NotEnough";
import { assertUnreachable } from "src/utils/internal/assertUnreachable";

/** Why work did not run, as an error with a tag. */
export const createReason = (
  unit: string,
  answer: Short | Over | Running | Already,
) => {
  if (answer.status === "short") {
    const { left, missing } = answer;

    return new NotEnough({ unit, left, missing });
  }

  if (answer.status === "over") {
    return new CapReached({ unit, left: answer.left });
  }

  if (answer.status === "running") {
    return new AlreadyRunning({ unit, until: answer.until });
  }

  if (answer.status === "already") {
    return new AlreadyDone({ unit, used: answer.used });
  }

  return assertUnreachable(answer);
};
