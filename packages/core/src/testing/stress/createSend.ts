import type { AttackRequest } from "src/types/AttackRequest";
import type { StressCustomer } from "src/types/internal/StressCustomer";

/** Lets go of the thread, so that others come in between. */
const step = () =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, 0);
  });

const toMessage = (error: unknown) => {
  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
};

/** Sends requests to your code, and writes down how long they waited and what came back. */
export const createSend = <Tx>(
  act: (request: AttackRequest<Tx>) => Promise<unknown>,
  cost: number,
) => {
  const waits: number[] = [];
  const messages: string[] = [];

  const send = async (
    { credits, runs }: StressCustomer<Tx>,
    { request, isBroken }: { request: string; isBroken: boolean },
  ) => {
    const begun = performance.now();
    const seen = { worked: 0, broke: false };

    const work = async () => {
      const from = performance.now();

      await step();
      seen.worked += performance.now() - from;

      if (isBroken) {
        seen.broke = true;

        throw new Error("The model is down. `stress` did that.");
      }

      runs.set(request, (runs.get(request) ?? 0) + 1);

      return cost;
    };

    try {
      await act({ credits, request, work });
    } catch (error) {
      if (!seen.broke) {
        messages.push(toMessage(error));
      }
    }

    waits.push(performance.now() - begun - seen.worked);
  };

  return { send, waits, messages };
};
