import type {
  Already,
  Done,
  Over,
  Running,
  Short,
  Work,
} from "@priemskiyyy/purse";

/** `spend` with either kind of price. */
export type LooseSpend = (
  options: Work & { cost?: number; most?: number },
  work: () => Promise<unknown>,
) => Promise<Done<unknown> | Short | Over | Running | Already>;
