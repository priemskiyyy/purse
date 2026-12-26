import { toTime } from "src/utils/internal/toTime";
import { describe, expect, it } from "vitest";

const LAST = new Date("9999-12-31T23:59:59.999Z");

describe("toTime", () => {
  it("takes the last moment that an ISO date can write", () => {
    expect(toTime(LAST, "`until`")).toBe(LAST.getTime());
  });

  it.each([new Date(LAST.getTime() + 1), new Date(Number.NaN)])(
    "refuses %s",
    (date) => {
      expect(() => toTime(date, "`until`")).toThrow(
        "`until` is no date before the year 10000.",
      );
    },
  );
});
