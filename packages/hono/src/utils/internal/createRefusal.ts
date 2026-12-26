import type { NoWork } from "src/types/internal/NoWork";
import type { Refusal } from "src/types/Refusal";
import { assertUnreachable } from "src/utils/internal/assertUnreachable";

/** What the API says about work that did not run. */
export const createRefusal = (unit: string, answer: NoWork): Refusal => {
  if (answer.status === "short") {
    const { left, missing } = answer;

    return { code: "NOT_ENOUGH", unit, left, missing };
  }

  if (answer.status === "over") {
    return { code: "CAP_REACHED", unit, left: answer.left };
  }

  if (answer.status === "running") {
    return { code: "ALREADY_RUNNING", unit, until: answer.until.toISOString() };
  }

  if (answer.status === "already") {
    return { code: "ALREADY_DONE", unit, used: answer.used };
  }

  return assertUnreachable(answer);
};
