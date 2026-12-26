import { toPlain } from "src/testing/toPlain";

const print = (value: unknown) => JSON.stringify(toPlain(value), null, 1);

/** Compares two plain values. The order of their keys does not matter. */
export const assertSame = (actual: unknown, expected: unknown) => {
  if (print(actual) !== print(expected)) {
    throw new Error(`Expected ${print(expected)}, and got ${print(actual)}`);
  }
};
