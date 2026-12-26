import type { Hint } from "src/types/Hint";

/** Whoever writes both prices makes no typo. */
type Sentence<Key extends string> = Key extends "cost" | "most"
  ? "Work has a `cost` that is known before, or a `most` until it is known. Not both"
  : `There is no option "${Key}" here`;

/** Refuses what is not in `Allowed`. A type parameter would take an option with a typo in it, and nobody would ever hear of it. */
export type NoOther<Options, Allowed> = {
  [Key in Exclude<keyof Options, keyof Allowed>]: Hint<Sentence<Key & string>>;
};
