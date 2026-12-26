import { attack } from "@priemskiyyy/purse/testing";
import { writeStory } from "src/writeStory";
import { expect, test } from "vitest";

test("a story holds against everything that attack does", async () => {
  const findings = await attack(({ credits, request, work }) =>
    writeStory(
      {
        credits,
        write: async () => ({ text: "Once upon a time", used: await work() }),
        save: async () => {},
      },
      request,
    ),
  );

  expect(findings).toEqual([]);
});
