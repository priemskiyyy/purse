import { clean } from "src/utils/internal/clean";

const LONGEST = 200;

/** The first line of a reason, without what a terminal would take for an order. */
export const toLine = (text: string) => {
  const [first = ""] = text.trim().split("\n");
  const line = clean(first);

  if (line.length <= LONGEST) {
    return line;
  }

  return `${line.slice(0, LONGEST)}...`;
};
