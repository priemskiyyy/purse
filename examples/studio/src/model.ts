/** What the studio needs from a language model. Its bill is known when it is done. */
export type Model = {
  write: (prompt: string) => Promise<{ text: string; credits: number }>;
  words: (prompt: string) => AsyncIterable<{ text: string; credits: number }>;
};
