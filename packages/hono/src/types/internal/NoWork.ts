import type { Already, Over, Running, Short } from "@priemskiyyy/purse";

/** Every answer that says why work did not run. */
export type NoWork = Short | Over | Running | Already;
