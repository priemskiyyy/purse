import type { EntryKind } from "src/types/EntryKind";

/**
 * One line of the log.
 *
 * @example
 * ```ts
 * const [newest] = await credits.log({ limit: 1 });
 * ```
 */
export type LogEntry = {
  /** A whole number of up to 18 digits, higher than that of every line before it. */
  id: string;
  kind: EntryKind;
  for: string;
  units: number;
  at: Date;
};
