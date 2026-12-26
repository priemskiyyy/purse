/**
 * Whose credits they are.
 *
 * @example
 * ```ts
 * const owner: Owner<"user" | "team"> = { type: "team", id: "acme" };
 * ```
 */
export type Owner<Type extends string = string> = { type: Type; id: string };
