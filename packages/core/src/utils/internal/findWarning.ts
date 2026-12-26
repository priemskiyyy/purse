import type { Warning } from "src/types/Warning";

/** Only the charge that gets there says it, or a customer would get a letter with each one after it. */
export const findWarning = ({
  before,
  after,
  low,
}: {
  before: number;
  after: number;
  low: number | undefined;
}): Warning => {
  if (before === after) {
    return null;
  }

  if (after === 0) {
    return "empty";
  }

  if (low !== undefined && before > low && after <= low) {
    return "low";
  }

  return null;
};
