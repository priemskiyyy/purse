/** Where a server stops: between any two things that it does. */
export type CrashPoint =
  | "before the hold"
  | "after the hold"
  | "in the work"
  | "before the end"
  | "after the end";
