/** The same value without the moments in it: two clocks never agree about them. */
export const hideTimes = (value: unknown): unknown => {
  if (value instanceof Date) {
    return "a time";
  }

  if (Array.isArray(value)) {
    return value.map(hideTimes);
  }

  if (typeof value !== "object" || value === null) {
    return value;
  }

  const entries: [string, unknown][] = Object.entries(value);

  return Object.fromEntries(
    entries.map(([key, held]) => [key, hideTimes(held)]),
  );
};
