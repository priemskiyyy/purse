import type { LooseSpend } from "src/types/internal/LooseSpend";

/** Tells `spend` that the work failed. The effect has the reason, so nobody hears of this one. */
class BrokenWork extends Error {}

/**
 * `spend` of the core wants to call the work, and an effect has to run where it stands: with its services, and so that it can be interrupted. So `spend` waits for the effect to say how it went. What a hold, a charge and a release have to survive is known there, and only there.
 */
export const startSpend = (
  spend: LooseSpend,
  options: Parameters<LooseSpend>[0],
) => {
  const started = Promise.withResolvers<{ status: "started" }>();
  const finished = Promise.withResolvers<unknown>();

  const answer = spend(options, () => {
    started.resolve({ status: "started" });

    return finished.promise;
  });

  return {
    /** Either the work may run, or the reason why not. */
    begun: Promise.race([started.promise, answer]),
    succeed: async (value: unknown) => {
      finished.resolve(value);

      return answer;
    },
    fail: async () => {
      finished.reject(new BrokenWork());

      try {
        await answer;
      } catch (error) {
        if (!(error instanceof BrokenWork)) {
          throw error;
        }
      }
    },
  };
};
