import type { EntryKind } from "src/types/EntryKind";

/**
 * A line for the log. `change` is what it does to all that somebody has, held or not. The sum of them is always what is there.
 *
 * @example
 * ```ts
 * const entry: Entry = {
 *   kind: "charge",
 *   for: "draft:42",
 *   units: 12,
 *   change: -12,
 * };
 * ```
 */
export type Entry = {
  kind: EntryKind;
  for: string;
  units: number;
  change: number;
};
