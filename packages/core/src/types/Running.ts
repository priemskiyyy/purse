/**
 * The same work runs right now, or its server died. After `until` it may run again.
 *
 * @example
 * ```ts
 * const running: Running = { status: "running", until: new Date() };
 * ```
 */
export type Running = { status: "running"; until: Date };
