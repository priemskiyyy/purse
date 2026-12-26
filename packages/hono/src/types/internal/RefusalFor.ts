import type { NoWork } from "src/types/internal/NoWork";
import type { Refusal } from "src/types/Refusal";

type Codes = {
  short: "NOT_ENOUGH";
  over: "CAP_REACHED";
  running: "ALREADY_RUNNING";
  already: "ALREADY_DONE";
};

/** What the API says for exactly these answers. */
export type RefusalFor<Answer extends NoWork> = Extract<
  Refusal,
  { code: Codes[Answer["status"]] }
>;
