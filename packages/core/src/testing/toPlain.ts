const compareKeys = ([one]: [string, unknown], [other]: [string, unknown]) => {
  if (one < other) {
    return -1;
  }

  return 1;
};

/** The same value with its keys in order, so that two of them can be compared as text. */
export const toPlain = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(toPlain);
  }

  if (typeof value !== "object" || value === null || value instanceof Date) {
    return value;
  }

  const entries: [string, unknown][] = Object.entries(value);

  return Object.fromEntries(
    entries.toSorted(compareKeys).map(([key, held]) => [key, toPlain(held)]),
  );
};
