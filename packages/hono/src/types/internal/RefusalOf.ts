import type { Refusal } from "src/types/Refusal";

/** Without a cap, nobody can reach it. */
export type RefusalOf<Options> = Options extends { cap: unknown }
  ? Refusal
  : Exclude<Refusal, { code: "CAP_REACHED" }>;
