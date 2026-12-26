import { ALLOWANCE_PREFIX } from "src/rules/allowancePrefix";
import { checkText } from "src/utils/internal/checkText";
import { PurseError } from "src/utils/PurseError";

/** What JavaScript writes for something that is not there. */
const NOTHING = /(?:^|:)(?:undefined|null|NaN|\[object \w+\])(?=:|$)/;

/** A code of its own, because names are made of what a request brings. */
const createNameError = (message: string) =>
  new PurseError({ code: "INVALID_NAME", message: `Purse: ${message}` });

/** The compiler takes `draft:${undefined}`, and it would be the same work for everybody. */
export const checkName = (name: string) => {
  checkText(name, "A name", createNameError);

  if (!/^[^:]+:\s*\S/.test(name) || NOTHING.test(name)) {
    throw createNameError(
      `"${name}" does not say what it is for. Write a kind and an id, such as "draft:42".`,
    );
  }

  if (name.startsWith(ALLOWANCE_PREFIX)) {
    throw createNameError(
      `Names with "${ALLOWANCE_PREFIX}" are for what a plan gives.`,
    );
  }
};
