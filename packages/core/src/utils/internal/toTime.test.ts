import { toTime } from "src/utils/internal/toTime";
import { describe, expect, it } from "vitest";

const LAST = new Date("9999-12-31T23:59:59.999Z");
const BOUGHT = new Date("2027-01-10T12:00:00Z");
/** The first number that is taken: September 9, 2001. */
const FIRST = Date.parse("2001-09-09T01:46:40Z");
const HOUR = 3_600_000;

describe("toTime", () => {
  it("takes the last moment that an ISO date can write", () => {
    expect(toTime(LAST, "`until`")).toBe(LAST.getTime());
  });

  it("takes the milliseconds of `Date.now()` for the same moment", () => {
    expect(toTime(BOUGHT.getTime(), "`until`")).toBe(BOUGHT.getTime());
  });

  it("takes the first moment that is no duration and no seconds", () => {
    expect(toTime(FIRST, "`until`")).toBe(FIRST);
  });

  it("keeps whole milliseconds, because the databases take no parts of one", () => {
    expect(toTime(BOUGHT.getTime() + 0.75, "`until`")).toBe(BOUGHT.getTime());
  });

  it.each([
    0,
    -86_400_000,
    HOUR,
    30 * 24 * HOUR,
    20 * 365 * 24 * HOUR,
    BOUGHT.getTime() / 1_000,
    FIRST - 1,
  ])("refuses the number %s, and takes it as a date", (moment) => {
    expect(() => toTime(moment, "`until`")).toThrow(
      `\`until\` is ${moment}, and as a date that is`,
    );
    expect(toTime(new Date(moment), "`until`")).toBe(moment);
  });

  it("says which date that is, and how to write a duration and seconds", () => {
    expect(() => toTime(HOUR, "`until`")).toThrow("1970-01-01T01:00:00.000Z");
    expect(() => toTime(HOUR, "`until`")).toThrow("`Date.now() + 3600000`");
    expect(() => toTime(HOUR, "`until`")).toThrow("`3600000 * 1_000`");
  });

  it("takes no number below that one, whatever it is", () => {
    const taken = [];

    for (let size = 0.001; size < 1e18; size *= 1.01) {
      for (const moment of [size, -size]) {
        try {
          taken.push(toTime(moment, "`until`"));
        } catch {
          // Refused, as it should be.
        }
      }
    }

    expect(taken.length).toBeGreaterThan(0);
    expect(Math.min(...taken)).toBeGreaterThanOrEqual(FIRST);
  });

  it.each([
    new Date(LAST.getTime() + 1),
    new Date(Number.NaN),
    LAST.getTime() + 1,
    Number.NaN,
    Infinity,
    -Infinity,
  ])("refuses %s", (moment) => {
    expect(() => toTime(moment, "`until`")).toThrow(
      "`until` is no date before the year 10000.",
    );
  });
});
