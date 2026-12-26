/** Where the server of a film dies, the first time that it tries. */
export type FilmPoint =
  | "before the hold"
  | "after the hold"
  | "after the work"
  | "before the charge"
  | "after the charge"
  | "after finish";
