import { findPeriod } from "src/rules/findPeriod";
import type { Every } from "src/types/Every";
import { describe, expect, it } from "vitest";

const HOUR = 3_600_000;

const toDay = (time: number) => new Date(time).toISOString().slice(0, 10);

const PERIODS: { every: Every; since: number | null }[] = [
  { every: "day", since: null },
  { every: "day", since: Date.UTC(2026, 5, 1, 9, 30) },
  { every: "week", since: null },
  { every: "week", since: Date.UTC(2026, 5, 3, 9, 30) },
  { every: "month", since: null },
  { every: "month", since: Date.UTC(2024, 1, 29) },
  // It begins after most of the moments that are asked about.
  { every: "month", since: Date.UTC(2030, 11, 31, 23, 59) },
];

describe("findPeriod", () => {
  it("ends a month from the 31st on the last day, and comes back to the 31st", () => {
    const since = Date.UTC(2027, 0, 31, 9);
    const starts: string[] = [];
    let now = since;

    for (let month = 0; month < 6; month += 1) {
      const { start, end } = findPeriod("month", now, since);

      starts.push(toDay(start));
      now = end;
    }

    expect(starts).toEqual([
      "2027-01-31",
      "2027-02-28",
      "2027-03-31",
      "2027-04-30",
      "2027-05-31",
      "2027-06-30",
    ]);
  });

  it("begins a month at the time that the plan was bought", () => {
    const since = Date.UTC(2027, 0, 12, 15, 30, 12, 7);

    const { start, end } = findPeriod(
      "month",
      Date.UTC(2027, 2, 12, 15),
      since,
    );

    expect(new Date(start).toISOString()).toBe("2027-02-12T15:30:12.007Z");
    expect(new Date(end).toISOString()).toBe("2027-03-12T15:30:12.007Z");
  });

  it("begins a week on Monday, and a month on the first", () => {
    const now = Date.UTC(2027, 0, 13, 5);

    expect(toDay(findPeriod("week", now, null).start)).toBe("2027-01-11");
    expect(toDay(findPeriod("month", now, null).start)).toBe("2027-01-01");
    expect(toDay(findPeriod("day", now, null).start)).toBe("2027-01-13");
  });

  it.each(PERIODS)(
    "puts every moment of four years into one period: $every since $since",
    ({ every, since }) => {
      const last = Date.UTC(2030, 11, 30);

      for (let now = Date.UTC(2026, 11, 30); now < last; now += 7 * HOUR) {
        const { start, end } = findPeriod(every, now, since);
        const next = findPeriod(every, end, since);
        const same = findPeriod(every, end - 1, since);

        expect([
          start <= now && now < end,
          next.start === end,
          same.start === start,
        ]).toEqual([true, true, true]);
      }
    },
  );
});
