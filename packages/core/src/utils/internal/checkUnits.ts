import { LARGEST } from "src/rules/largest";
import { createInputError } from "src/utils/internal/createInputError";

export const checkUnits = (units: unknown, what: string) => {
  if (typeof units !== "number" || !Number.isSafeInteger(units) || units < 0) {
    throw createInputError(
      `${what} is ${String(units)}. It has to be a whole number from 0, so count in the smallest unit.`,
    );
  }

  if (units > LARGEST) {
    throw createInputError(
      `${what} is ${units}. These are more units than one balance can count.`,
    );
  }
};
