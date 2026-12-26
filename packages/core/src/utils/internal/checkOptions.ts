import type { AllUnits } from "src/types/AllUnits";
import { checkText } from "src/utils/internal/checkText";
import { checkUnits } from "src/utils/internal/checkUnits";
import { createInputError } from "src/utils/internal/createInputError";
import { toRule } from "src/utils/internal/toRule";
import { PurseError } from "src/utils/PurseError";

const check = <Type extends string>(
  owners: string[],
  units: AllUnits<Type>,
) => {
  if (owners.length === 0) {
    throw createInputError(
      "`owners` is empty, so nobody could have a balance.",
    );
  }

  for (const type of owners) {
    checkText(type, "The type of an owner");

    if (type.includes(":")) {
      throw createInputError(
        `"${type}" is no type of an owner, because "user:ada" is how one is written.`,
      );
    }
  }

  for (const [name, { allow, low }] of Object.entries(units)) {
    checkText(name, "The name of a unit");

    if (low !== undefined) {
      checkUnits(low, `\`low\` of ${name}`);
    }

    if (allow !== undefined && typeof allow !== "function") {
      toRule(allow);
    }
  }
};

/** Finds at the start what would otherwise be found by the first customer. */
export const checkOptions = <Type extends string>({
  owners,
  units,
}: {
  owners: string[];
  units: AllUnits<Type>;
}) => {
  try {
    check(owners, units);
  } catch (error) {
    if (!(error instanceof PurseError)) {
      throw error;
    }

    throw new PurseError({
      code: "INVALID_CONFIGURATION",
      message: error.message,
      cause: error,
    });
  }
};
