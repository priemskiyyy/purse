import type { Hold } from "src/types/Hold";
import { assertUnreachable } from "src/utils/internal/assertUnreachable";

const countOne = ({ most, due, closed }: Hold, now: number) => {
  if (closed === null && due > now) {
    return most;
  }

  // Its server died, and whoever changes something next will let it go.
  if (closed === null) {
    return 0;
  }

  if (closed.how === "charged") {
    return closed.used;
  }

  if (
    closed.how === "refunded" ||
    closed.how === "released" ||
    closed.how === "late"
  ) {
    return 0;
  }

  return assertUnreachable(closed);
};

/** What a cap has used and holds since the beginning of its period. */
export const countCapped = (
  holds: Hold[],
  { name, since }: { name: string; since: number },
  now: number,
) =>
  holds
    .filter(({ cap, at }) => cap === name && at >= since)
    .reduce((total, hold) => total + countOne(hold, now), 0);
