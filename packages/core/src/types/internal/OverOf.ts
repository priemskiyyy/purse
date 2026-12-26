import type { Over } from "src/types/Over";

/** `over` has to be handled exactly where there may be a cap. */
export type OverOf<Options> = Options extends { cap?: unknown }
  ? "cap" extends keyof Options
    ? [Options["cap"]] extends [undefined]
      ? never
      : Over
    : never
  : never;
