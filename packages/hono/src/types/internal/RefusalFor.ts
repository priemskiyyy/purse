import type { NoWork } from "src/types/internal/NoWork";
import type { Refusal } from "src/types/Refusal";

/** What the API says for exactly these answers. */
export type RefusalFor<Answer extends NoWork> = Extract<
  Refusal,
  { status: Answer["status"] }
>;
