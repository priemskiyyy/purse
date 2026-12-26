import { PurseError } from "src/utils/PurseError";

/** In milliseconds. Long enough for a connection that was cut, and too short for a customer to notice. */
const PAUSES = [20, 200];

const wait = (length: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, length);
  });

/** The work is done, and only its answer from the store was lost. To ask again does no harm, because a name is charged once. */
export const repeat = async <Answer>(run: () => Promise<Answer>) => {
  for (const pause of PAUSES) {
    try {
      return await run();
    } catch (error) {
      // The call itself is wrong, so the next answer would be the same.
      if (error instanceof PurseError) {
        throw error;
      }

      await wait(pause);
    }
  }

  return run();
};
