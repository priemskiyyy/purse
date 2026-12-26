import type { Row } from "src/types/Row";
import { readText } from "src/utils/internal/readText";

/** Purse asks for whole numbers as texts, because the drivers do not agree on what a `bigint` is. */
export const readNumber = (row: Row, column: string) =>
  Number.parseInt(readText(row, column), 10);
