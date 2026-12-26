import type { Units } from "src/types/Units";

/**
 * What came of giving. `already` means that it was given before under this name.
 *
 * @example
 * ```ts
 * const given: Given = { status: "given", left: 1000 };
 * ```
 */
export type Given = { status: "given"; left: Units } | { status: "already" };
