import { createTestPurse } from "@priemskiyyy/purse/testing";
import { openChat } from "src/openChat";
import { units } from "src/units";
import { expect, test } from "vitest";

const words = async function* () {
  for (const text of ["Once", "upon", "a", "time"]) {
    yield { text, credits: 3 };
  }
};

test("whoever closes the page pays for what was written until then", async () => {
  const books = createTestPurse({ options: { owners: ["user"], units } });
  const { credits } = books.customer("ada");

  const chat = await openChat(
    { credits, words },
    { request: "1", prompt: "A story" },
  );

  if (chat.status !== "open") {
    throw new Error("There are 50 credits.");
  }

  const heard: string[] = [];

  for await (const word of chat.value) {
    heard.push(word);

    if (heard.length === 2) {
      break;
    }
  }

  expect(heard).toEqual(["Once", "upon"]);
  expect(await chat.done).toMatchObject({ status: "charged", used: 6 });
  expect(await credits.state()).toMatchObject({ left: 44, held: 0 });
});
