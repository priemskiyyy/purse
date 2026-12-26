import { monthly } from "@priemskiyyy/purse";
import type { Allowance, Duration } from "@priemskiyyy/purse";
import { createTestPurse } from "@priemskiyyy/purse/testing";
import { expect, test } from "vitest";

const trial: Allowance = {
  units: 100,
  until: new Date("2027-02-15T00:00:00Z"),
};

const paid = monthly(500, { since: new Date("2027-01-20T00:00:00Z") });

/** It is January 20 when somebody changes from one plan to another. What is left then, on February 1, 15 and 20. */
const CHANGES: {
  about: string;
  from: Allowance;
  spent: number;
  to: Allowance;
  left: number[];
}[] = [
  {
    about: "a trial with 40 used, and then a better plan",
    from: trial,
    spent: 40,
    to: monthly(500),
    left: [560, 560, 500, 500],
  },
  {
    about: "a trial that is used up, and then a better plan",
    from: trial,
    spent: 100,
    to: monthly(500),
    left: [500, 500, 500, 500],
  },
  {
    about: "a trial with 40 used, and then a smaller plan",
    from: trial,
    spent: 40,
    to: monthly(20),
    left: [80, 60, 20, 20],
  },
  {
    about: "500 a month with 100 used, and then 20 a month",
    from: monthly(500),
    spent: 100,
    to: monthly(20),
    left: [400, 20, 20, 20],
  },
  {
    about: "500 from today on with 100 used, and then 20 a month",
    from: paid,
    spent: 100,
    to: monthly(20),
    left: [420, 400, 400, 20],
  },
  {
    about: "500 from today on with nothing used, and then 20 a month",
    from: paid,
    spent: 0,
    to: monthly(20),
    left: [20, 20, 20, 20],
  },
];

const LATER: Duration[] = ["12d", "14d", "5d"];

test.each(CHANGES)("$about", async ({ from, spent, to, left }) => {
  const plan = { now: from };

  const { customer, advance } = createTestPurse(
    {
      options: {
        owners: ["user"],
        units: { credits: { allow: () => plan.now } },
      },
    },
    { now: "2027-01-20T12:00:00Z" },
  );

  const { credits } = customer("ada");

  if (spent > 0) {
    await credits.spend({ for: "draft:1", cost: spent }, async () => null);
  }

  plan.now = to;

  const seen = [await credits.left()];

  for (const length of LATER) {
    advance(length);
    seen.push(await credits.left());
  }

  expect(seen).toEqual(left);
});
