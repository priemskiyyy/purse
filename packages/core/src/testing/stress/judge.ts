import { compare } from "src/testing/stress/compare";
import type { StressCustomer } from "src/types/internal/StressCustomer";
import type { StressFinding } from "src/types/StressFinding";

/** Compares what one customer paid with the work that they got. */
export const judge = async <Tx>(
  { credits, isRich, runs }: StressCustomer<Tx>,
  cost: number,
): Promise<[StressFinding, boolean][]> => {
  const { held, paid, isSame } = await compare(credits);
  const price = runs.size * cost;

  return [
    ["a customer who can pay gets nothing", isRich && runs.size === 0],
    [
      "a request did its work more than once",
      [...runs.values()].some((count) => count > 1),
    ],
    ["a customer paid more than the work cost", paid > price],
    ["a customer paid less than the work cost", paid < price],
    ["credits stay aside after the work", held > 0],
    ["the log and the balance do not agree", !isSame],
  ];
};
