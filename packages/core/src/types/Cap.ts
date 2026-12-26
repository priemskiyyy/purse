import type { Every } from "src/types/Every";

/**
 * At most so many for one name in each period: a member of a team, or one feature. What is held counts too.
 *
 * @example
 * ```ts
 * const cap: Cap = { name: "member:bob", units: 200, every: "month" };
 * ```
 */
export type Cap = { name: string; units: number; every: Every };
