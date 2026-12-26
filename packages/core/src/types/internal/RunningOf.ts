import type { Running } from "src/types/Running";

/** `running` has to be handled exactly where the work may ask to be alone. */
export type RunningOf<Options> = Options extends { isAlone?: unknown }
  ? "isAlone" extends keyof Options
    ? true extends Options["isAlone"]
      ? Running
      : never
    : never
  : never;
