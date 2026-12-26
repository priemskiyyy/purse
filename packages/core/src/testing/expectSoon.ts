/** Shorter than what a test runner waits, so that somebody hears why. */
const PATIENCE = 4_000;

/** Says what may be wrong when this waits for a lock that nobody will let go. */
export const expectSoon = async (work: Promise<unknown>, hint: string) => {
  const { promise, reject } = Promise.withResolvers<never>();

  const timer = setTimeout(() => {
    reject(new Error(`Nothing happened for ${PATIENCE / 1_000} s. ${hint}`));
  }, PATIENCE);

  try {
    await Promise.race([work, promise]);
  } finally {
    clearTimeout(timer);
  }
};
