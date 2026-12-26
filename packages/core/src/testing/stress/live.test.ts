import { live } from "src/testing/stress/live";
import type { StressStory } from "src/types/internal/StressStory";
import { expect, it } from "vitest";

const STORIES: { trouble: StressStory["trouble"]; happened: string[] }[] = [
  { trouble: "none", happened: ["asks", "hears"] },
  { trouble: "double click", happened: ["asks", "asks", "hears", "hears"] },
  { trouble: "sent again", happened: ["asks", "hears", "asks", "hears"] },
  { trouble: "broken work", happened: ["breaks", "hears", "asks", "hears"] },
];

it.each(STORIES)("lives through: $trouble", async ({ trouble, happened }) => {
  const seen: string[] = [];

  await live({ request: "r1", customer: 0, trouble }, async ({ isBroken }) => {
    seen.push(isBroken ? "breaks" : "asks");
    await Promise.resolve();
    seen.push("hears");
  });

  expect(seen).toEqual(happened);
});
