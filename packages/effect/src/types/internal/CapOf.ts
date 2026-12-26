import type { CapReached } from "src/errors/CapReached";

/** Without a cap, nobody can reach it. */
export type CapOf<Options> = Options extends { cap: infer Cap }
  ? [Cap] extends [undefined]
    ? never
    : CapReached
  : never;
