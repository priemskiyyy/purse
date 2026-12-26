import { createPick } from "src/testing/createPick";
import type { StressStory } from "src/types/internal/StressStory";

const TROUBLES: StressStory["trouble"][] = [
  "double click",
  "sent again",
  "broken work",
];

/** One of ten requests has the first trouble, one the second, and one the third. */
const ALL = 10;

export const tellStories = (
  times: number,
  { run, customers, seed }: { run: string; customers: number; seed: number },
) => {
  const pick = createPick(seed);

  return Array.from({ length: times }, (_, index): StressStory => ({
    request: `r${index + 1}-${run}`,
    customer: index % customers,
    trouble: TROUBLES[pick(ALL)] ?? "none",
  }));
};
