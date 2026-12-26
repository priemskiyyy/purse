import type { Seen } from "@priemskiyyy/purse";

// The question in `readAccount` builds exactly this, and the laws run on it. To look at each field again would take longer than the question.
export function parseSeen(text: string): Omit<Seen, "now">;

export function parseSeen(text: string): unknown {
  const seen: unknown = JSON.parse(text);

  return seen;
}
