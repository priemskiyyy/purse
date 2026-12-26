import type { Charged } from "src/types/Charged";

/**
 * An answer that comes piece by piece. Read `value`, and it is paid at its end.
 *
 * @example
 * ```ts
 * if (chat.status === "open") {
 *   for await (const word of chat.value) {
 *     await page.write(word);
 *
 *     // Whoever has left does not pay for the rest.
 *     if (page.aborted) {
 *       break;
 *     }
 *   }
 * }
 * ```
 */
export type Opened<Value> = {
  status: "open";
  value: AsyncGenerator<Value, void, undefined>;
  /** How it ended. A stream that nobody reads and nobody closes never ends, and its units come back after `within`. */
  done: Promise<Charged>;
};
