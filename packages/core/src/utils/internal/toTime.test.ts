import { toTime } from "src/utils/internal/toTime";
import { describe, expect, it } from "vitest";

const LAST = new Date("9999-12-31T23:59:59.999Z");
const BOUGHT = new Date("2027-01-10T12:00:00Z");

describe("toTime", () => {
  it("takes the last moment that an ISO date can write", () => {
    expect(toTime(LAST, "`until`")).toBe(LAST.getTime());
  });

  it("takes the milliseconds of `Date.now()` for the same moment", () => {
    expect(toTime(BOUGHT.getTime(), "`until`")).toBe(BOUGHT.getTime());
  });

  it("keeps whole milliseconds, because the databases take no parts of one", () => {
    expect(toTime(BOUGHT.getTime() + 0.75, "`until`")).toBe(BOUGHT.getTime());
  });

  // What somebody imports may be old: 0 and before, and all around the numbers that are taken for seconds.
  it.each([-86_400_000, 0, 999_999_999, 10_000_000_000])(
    "takes the old moment %s",
    (moment) => {
      expect(toTime(moment, "`since`")).toBe(moment);
    },
  );

  it.each([1_000_000_000, 1_799_582_400, 9_999_999_999])(
    "refuses %s, which is seconds, and takes it as a date",
    (moment) => {
      expect(() => toTime(moment, "`until`")).toThrow(
        `\`until\` is ${moment}, which looks like seconds.`,
      );
      expect(toTime(new Date(moment), "`until`")).toBe(moment);
    },
  );

  it.each([
    new Date(LAST.getTime() + 1),
    new Date(Number.NaN),
    LAST.getTime() + 1,
    Number.NaN,
    Infinity,
  ])("refuses %s", (moment) => {
    expect(() => toTime(moment, "`until`")).toThrow(
      "`until` is no date before the year 10000.",
    );
  });
});
