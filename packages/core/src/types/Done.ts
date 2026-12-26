import type { Units } from "src/types/Units";
import type { Warning } from "src/types/Warning";

/**
 * The work ran and is paid.
 *
 * @example
 * ```ts
 * const draft: Done<string> = {
 *   status: "done",
 *   value: "Dear Ada",
 *   used: 12,
 *   lost: 0,
 *   left: 88,
 *   warning: null,
 * };
 * ```
 */
export type Done<Value> = {
  status: "done";
  value: Value;
  used: number;
  /** Used and not paid: more than what was held, or more than what was there when the work took longer than `within`. */
  lost: number;
  left: Units;
  warning: Warning;
};
