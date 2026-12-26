import type { Balance } from "@priemskiyyy/purse";
import type { Model } from "src/model";

type Needs = {
  credits: Balance;
  words: Model["words"];
};

/** Word by word. Whoever closes the page pays for what was written until then. */
export const openChat = (
  { credits, words }: Needs,
  { request, prompt }: { request: string; prompt: string },
) =>
  credits.stream({ for: `chat:${request}`, most: 50 }, async function* (cost) {
    for await (const { text, credits: used } of words(prompt)) {
      cost.add(used);
      yield text;
    }
  });
