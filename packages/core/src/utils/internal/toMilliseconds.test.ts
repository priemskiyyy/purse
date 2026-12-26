import { toMilliseconds } from "src/utils/internal/toMilliseconds";
import { describe, expect, it } from "vitest";

describe("toMilliseconds", () => {
  it.each([
    { duration: "250ms", length: 250 },
    { duration: "10m", length: 600_000 },
    { duration: "1.5h", length: 5_400_000 },
    { duration: "30d", length: 2_592_000_000 },
    // The databases take no parts of a millisecond.
    { duration: "0.0333s", length: 33 },
    { duration: "1ms", length: 1 },
    { duration: "36525d", length: 3_155_760_000_000 },
  ])("reads $duration", ({ duration, length }) => {
    expect(toMilliseconds(duration)).toBe(length);
  });

  it.each(["10", "1 h", "-1h", "", "1w", "1e3s", "1constructor"])(
    'refuses "%s"',
    (duration) => {
      expect(() => toMilliseconds(duration)).toThrow("is no time");
    },
  );

  it.each(["0m", "0.1ms", "36526d"])(
    "refuses %s, which nobody can wait for",
    (duration) => {
      expect(() => toMilliseconds(duration)).toThrow("a hundred years");
    },
  );
});
