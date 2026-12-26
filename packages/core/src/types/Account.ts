import type { Grant } from "src/types/Grant";
import type { Hold } from "src/types/Hold";

/**
 * One balance, as the rules see it. A store may leave out what is closed and was not asked for.
 *
 * @example
 * ```ts
 * const account: Account = { grants: [], holds: [], order: 0 };
 * ```
 */
export type Account = {
  grants: Grant[];
  holds: Hold[];
  /** The highest `order` of its grants. The next one gets a higher one. */
  order: number;
};
