/** Says so when this does not throw, or throws something else. */
export const assertThrows = async (
  run: () => Promise<unknown>,
  message: string,
) => {
  const thrown = await run().then(
    () => null,
    (error: unknown) => error,
  );

  if (!(thrown instanceof Error) || !thrown.message.includes(message)) {
    throw new Error(
      `Expected an error with "${message}", and got ${String(thrown)}`,
      {
        cause: thrown,
      },
    );
  }
};
