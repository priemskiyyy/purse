import type { Already } from "src/types/Already";
import type { Over } from "src/types/Over";
import type { Running } from "src/types/Running";
import type { Short } from "src/types/Short";

/** Why work does not begin. */
export type Reason = Short | Running | Already | Over;
