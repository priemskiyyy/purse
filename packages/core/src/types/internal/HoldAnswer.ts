import type { Reason } from "src/types/internal/Reason";

/** What the rules say about a hold. */
export type HoldAnswer =
  { status: "held"; most: number; turn: number } | Reason;
