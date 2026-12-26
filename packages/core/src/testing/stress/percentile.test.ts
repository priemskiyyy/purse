import { percentile } from "src/testing/stress/percentile";
import { describe, expect, it } from "vitest";

const HUNDRED = Array.from({ length: 100 }, (_, index) => index + 1);

describe("percentile", () => {
  it.each([
    { sorted: HUNDRED, share: 50, value: 50 },
    { sorted: HUNDRED, share: 99, value: 99 },
    { sorted: [1, 2, 3], share: 50, value: 2 },
    { sorted: [7], share: 50, value: 7 },
    { sorted: [1.26], share: 95, value: 1.3 },
    // Nothing was sent.
    { sorted: [], share: 95, value: 0 },
  ])(
    "of $sorted.length numbers, at most $value for $share of 100",
    ({ sorted, share, value }) => {
      expect(percentile(sorted, share)).toBe(value);
    },
  );
});
