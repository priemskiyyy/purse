import type { Opened } from "@priemskiyyy/purse";
import type { Context } from "hono";
import { streamText } from "hono/streaming";

/** Word by word to whoever reads. When they leave, nobody writes for them any more, and nobody pays for it. */
export const sendChat = (context: Context, { value }: Opened<string>) =>
  streamText(context, async (page) => {
    for await (const word of value) {
      await page.write(word);

      // Hono goes on when nobody reads, and each word costs.
      if (page.aborted) {
        return;
      }
    }
  });
