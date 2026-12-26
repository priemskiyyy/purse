import type { Opened } from "@priemskiyyy/purse";
import { createTestPurse } from "@priemskiyyy/purse/testing";
import { Hono } from "hono";
import { answerChat } from "src/answerChat";
import { openChat } from "src/openChat";
import { sendChat } from "src/sendChat";
import { units } from "src/units";
import { describe, expect, it } from "vitest";

const WORDS = 20;

const words = async function* () {
  for (let word = 0; word < WORDS; word += 1) {
    yield { text: "word ", credits: 1 };
  }
};

type Send = (chat: Opened<string>) => Response | Promise<Response>;

/** Both ways that the docs show. */
const WAYS: [string, Send][] = [
  [
    "sendChat",
    (chat) =>
      new Hono().get("/", (context) => sendChat(context, chat)).request("/"),
  ],
  ["answerChat", answerChat],
];

/** A page that asks for a chat, and the credits of its reader. */
const open = async (send: Send) => {
  const books = createTestPurse({ options: { owners: ["user"], units } });
  const { credits } = books.customer("ada");

  const chat = await openChat(
    { credits, words },
    { request: "1", prompt: "A story" },
  );

  if (chat.status !== "open") {
    throw new Error("There are 50 credits.");
  }

  return { response: await send(chat), done: chat.done, credits };
};

describe.each(WAYS)("%s", (_, send) => {
  it("costs all of it when somebody reads to the end", async () => {
    const { response, done, credits } = await open(send);

    expect(await response.text()).toBe("word ".repeat(WORDS));
    expect(await done).toMatchObject({ status: "charged", used: WORDS });
    expect(await credits.state()).toMatchObject({ held: 0 });
  });

  it("costs what came until then when somebody leaves the page", async () => {
    const { response, done, credits } = await open(send);
    const reader = response.body?.getReader();

    for (let read = 0; read < 5; read += 1) {
      await reader?.read();
    }

    await reader?.cancel();

    const paid = await done;

    if (paid.status !== "charged") {
      throw new Error(`The chat is ${paid.status}.`);
    }

    const { used } = paid;

    expect(used).toBeGreaterThanOrEqual(5);
    // One or two words may be on their way when somebody leaves.
    expect(used).toBeLessThanOrEqual(7);
    expect(await credits.state()).toMatchObject({ held: 0 });
  });
});
