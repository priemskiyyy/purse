import type { Cost } from "@priemskiyyy/purse";

const WORDS = ["Once", "upon", "a", "time", "a", "cat", "paid", "for", "words"];

/** Stands for a model that takes its time. Each word costs one. */
export async function* writeWords(cost: Cost) {
  for (const word of WORDS) {
    await new Promise((resolve) => {
      setTimeout(resolve, 100);
    });
    cost.add(1);
    yield `${word} `;
  }
}
