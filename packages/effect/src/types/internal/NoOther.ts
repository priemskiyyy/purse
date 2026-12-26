import type { Hint } from "@priemskiyyy/purse";

/** Refuses an option that does not exist. TypeScript allows it otherwise, because it takes the type of the options from the options. */
export type NoOther<Options, Allowed> = {
  [
    Key in Exclude<keyof Options, keyof Allowed>
  ]: Hint<`There is no option "${Key & string}" here`>;
};
