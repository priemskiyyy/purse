import type { Hold } from "src/types/Hold";

/** What ends first comes first. A store gives its rows in any order, so two that end together need one as well: their names. */
export const compareDues = (one: Hold, other: Hold) => {
  if (one.due !== other.due) {
    return one.due - other.due;
  }

  if (one.for < other.for) {
    return -1;
  }

  return 1;
};
