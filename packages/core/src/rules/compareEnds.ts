import type { Grant } from "src/types/Grant";

/** What ends first is spent first, so nothing ends unused that did not have to. Of two that end together, the older one. */
export const compareEnds = (one: Grant, other: Grant) => {
  if (one.until === other.until) {
    return one.order - other.order;
  }

  // Two that never end were equal above, so this is never Infinity minus Infinity.
  return (one.until ?? Infinity) - (other.until ?? Infinity);
};
