import { daily, monthly } from "@priemskiyyy/purse";

/** What is counted, and what everybody gets for nothing. */
export const units = {
  credits: { allow: monthly(50), low: 10 },
  exports: { allow: daily(3) },
};
