/**
 * What something is for: a kind, a colon and an id. The same name never pays twice and is never given twice, so whoever asks again does no harm. Only `tidy` and `forget` make a name new again.
 *
 * @example
 * ```ts
 * const name: Name = "draft:42";
 * ```
 */
export type Name = `${string}:${string}`;
