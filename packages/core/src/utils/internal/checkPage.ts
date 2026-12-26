import { createInputError } from "src/utils/internal/createInputError";

const LONGEST = 1_000;

export const checkPage = ({
  limit,
  before,
}: {
  limit: number;
  before: string | undefined;
}) => {
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > LONGEST) {
    throw createInputError(
      `A page of the log has 1 to ${LONGEST} lines, and not ${limit}.`,
    );
  }

  // Longer numbers than that are no numbers for a database.
  if (before !== undefined && !/^\d{1,18}$/.test(before)) {
    throw createInputError(
      `"${before}" is no line of the log. Give the \`id\` of one.`,
    );
  }
};
