/** Gives back what `run` answered. The types of a client often say something else about the answer of a transaction. */
export const keepAnswer = async <Transaction, Value>(
  begin: (
    run: (transaction: Transaction) => Promise<void>,
  ) => PromiseLike<unknown>,
  run: (transaction: Transaction) => Promise<Value>,
) => {
  const kept: { answer?: { value: Value } } = {};

  await begin(async (transaction) => {
    kept.answer = { value: await run(transaction) };
  });

  if (kept.answer === undefined) {
    throw new Error("The transaction ended before its work was done.");
  }

  return kept.answer.value;
};
