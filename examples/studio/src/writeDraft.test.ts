import { attack, createTestPurse } from "@priemskiyyy/purse/testing";
import { units } from "src/units";
import { writeDraft } from "src/writeDraft";
import { expect, test } from "vitest";

const start = () => {
  const books = createTestPurse({ options: { owners: ["user"], units } });
  const { credits } = books.customer("ada");

  return { books, credits };
};

const write = async () => ({ text: "Once upon a time", credits: 12 });

test("a draft costs what the model used", async () => {
  const { credits } = start();

  const ask = () =>
    writeDraft({ credits, write }, { request: "42", prompt: "A story" });

  expect(await ask()).toBe("Once upon a time (38 left)");
  expect(await ask()).toBe("this draft was written before");
  expect(await credits.left()).toBe(38);
});

test("next month there are new credits", async () => {
  const { books, credits } = start();

  await credits.spend({ for: "film:1", cost: 50 }, async () => "a film");

  const ask = () =>
    writeDraft({ credits, write }, { request: "1", prompt: "A story" });

  expect(await ask()).toBe("50 credits missing");
  books.advance("31d");
  expect(await ask()).toBe("Once upon a time (38 left)");
});

test("a draft is paid once, whatever customers, networks and servers do", async () => {
  const findings = await attack(({ credits, request, work }) =>
    writeDraft(
      {
        credits,
        write: async () => ({
          text: "Once upon a time",
          credits: await work(),
        }),
      },
      { request, prompt: "A story" },
    ),
  );

  expect(findings).toEqual([]);
});
