import type { Cap } from "src/types/Cap";
import type { Duration } from "src/types/Duration";
import type { Name } from "src/types/Name";

/**
 * What is said about every piece of work.
 *
 * @example
 * ```ts
 * const work: Work = { for: "draft:42", within: "2m" };
 * ```
 */
export type Work = {
  for: Name;
  /** How long it may take, and `"10m"` without it. After that its server counts as dead, and the units go back. */
  within?: Duration;
  cap?: Cap;
};
