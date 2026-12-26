export const isObject = (
  value: unknown,
): value is { [name: string]: unknown } =>
  typeof value === "object" && value !== null;
