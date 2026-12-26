import type { Account } from "src/types/Account";
import type { Entry } from "src/types/Entry";

/**
 * What a rule decided: how the account is now, what to write into the log, and what to say. A grant or a hold that did not change is the same object as before, and one that is not there was not shown: only `tidy` and `forget` delete.
 *
 * @example
 * ```ts
 * const step: Step<null> = { account, entries: [], answer: null };
 * ```
 */
export type Step<Answer> = {
  account: Account;
  entries: Entry[];
  answer: Answer;
};
