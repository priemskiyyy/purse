import type { Part } from "src/types/Part";

/** The first units are used, and the rest is what goes back. */
export const split = (parts: Part[], used: number) => {
  const kept: Part[] = [];
  const rest: Part[] = [];
  let open = used;

  for (const { grant, units } of parts) {
    const some = Math.min(units, open);

    open -= some;

    if (some > 0) {
      kept.push({ grant, units: some });
    }

    if (units > some) {
      rest.push({ grant, units: units - some });
    }
  }

  return { kept, rest };
};
