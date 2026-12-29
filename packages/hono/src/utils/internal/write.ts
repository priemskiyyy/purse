import type { Written } from "src/types/internal/Written";

/** JSON would make a text of a date. Milliseconds can be compared and counted. */
export function write<Value>(value: Value): Written<Value>;

export function write(value: unknown): unknown {
  if (value instanceof Date) {
    return value.getTime();
  }

  if (Array.isArray(value)) {
    return value.map(write);
  }

  if (typeof value !== "object" || value === null) {
    return value;
  }

  const parts: [string, unknown][] = Object.entries(value);

  return Object.fromEntries(parts.map(([name, part]) => [name, write(part)]));
}
