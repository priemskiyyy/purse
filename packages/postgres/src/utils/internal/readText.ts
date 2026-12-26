import type { Row } from "src/types/Row";

/** Reads one column, and says so when a driver was told to parse it in another way. */
export const readText = (row: Row, column: string) => {
  const value = row[column];

  if (typeof value !== "string") {
    throw new Error(
      `Purse: PostgreSQL answered ${typeof value} for "${column}". Does the driver change what it reads?`,
    );
  }

  return value;
};
