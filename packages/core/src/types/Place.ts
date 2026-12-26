import type { Owner } from "src/types/Owner";

/**
 * One balance: whose it is, and of what.
 *
 * @example
 * ```ts
 * const place: Place = { owner: { type: "user", id: "ada" }, unit: "credits" };
 * ```
 */
export type Place = { owner: Owner; unit: string };
