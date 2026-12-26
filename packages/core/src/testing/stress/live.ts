import type { StressStory } from "src/types/internal/StressStory";
import { assertUnreachable } from "src/utils/internal/assertUnreachable";

/** Lets one request happen, with whatever goes wrong around it. */
export const live = async (
  { trouble }: StressStory,
  send: (options: { isBroken: boolean }) => Promise<void>,
) => {
  const ask = () => send({ isBroken: false });

  if (trouble === "none") {
    return ask();
  }

  if (trouble === "double click") {
    await Promise.all([ask(), ask()]);

    return undefined;
  }

  if (trouble === "sent again") {
    await ask();

    return ask();
  }

  if (trouble === "broken work") {
    await send({ isBroken: true });

    return ask();
  }

  return assertUnreachable(trouble);
};
