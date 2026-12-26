import type { Driver } from "src/types/Driver";

/** Asks a question that always has one row for an answer. */
export const askOne = async <Tx>(
  { query }: Driver<Tx>,
  text: string,
  values: string[],
  tx: Tx | null,
) => {
  const [row] = await query(text, values, tx);

  if (row === undefined) {
    throw new Error("Purse: PostgreSQL answered nothing.");
  }

  return row;
};
