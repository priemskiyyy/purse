import type { Opened } from "@priemskiyyy/purse";

/** For every server that takes a `Response`. Nothing is written before somebody reads, and whoever leaves ends it. */
export const answerChat = ({ value }: Opened<string>) => {
  const encoder = new TextEncoder();

  const body = new ReadableStream<Uint8Array>({
    pull: async (page) => {
      const { done, value: word } = await value.next();

      if (done === true) {
        page.close();

        return;
      }

      page.enqueue(encoder.encode(word));
    },
    cancel: async () => {
      await value.return();
    },
  });

  return new Response(body, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
};
