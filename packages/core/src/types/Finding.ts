/**
 * What `attack` found. Each says what a customer or your bill would see.
 *
 * @example
 * ```ts
 * const findings: Finding[] = await attack(act);
 * ```
 */
export type Finding =
  | "a customer who can pay gets nothing"
  | "the work costs something else than what it used"
  | "credits stay aside after the work"
  | "a double click does the work twice"
  | "a double click is paid twice"
  | "a double click is not paid"
  | "a request that is sent again does the work again"
  | "a request that is sent again is paid again"
  | "a request that is sent again is not paid"
  | "a second request is taken for the first one"
  | "somebody without credits gets the work"
  | "requests at the same time get more than there is"
  | "work that broke is paid"
  | "work that broke keeps credits aside"
  | "work that broke cannot be tried again"
  | "a server that died keeps credits for more than a day";
