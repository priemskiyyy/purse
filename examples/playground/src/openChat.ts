import { setTimeout as sleep } from "node:timers/promises";
import type { Balance } from "@priemskiyyy/purse";

const WORDS = 20;

/** One credit for each word, and none for a word that nobody waited for. */
export const openChat = (credits: Balance, id: string) =>
  credits.stream(
    { for: `chat:${id}`, most: WORDS, within: "5s" },
    async function* (cost) {
      for (let word = 1; word <= WORDS; word += 1) {
        await sleep(80);
        cost.add(1);
        yield `word ${word}\n`;
      }
    },
  );
