import { readNumber } from "src/utils/internal/readNumber";
import { readText } from "src/utils/internal/readText";
import { expect, test } from "vitest";

test("a driver that reads a column in another way is told", () => {
  const row = { id: 1n, units: 2, kind: undefined };

  expect(() => readText(row, "id")).toThrow('bigint for "id"');
  expect(() => readNumber(row, "units")).toThrow('number for "units"');
  expect(() => readText(row, "kind")).toThrow('undefined for "kind"');
});
