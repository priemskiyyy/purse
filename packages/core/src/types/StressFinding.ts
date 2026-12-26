/**
 * What `stress` found when it compared the books with the work.
 *
 * @example
 * ```ts
 * const findings: StressFinding[] = report.findings;
 * ```
 */
export type StressFinding =
  | "a customer who can pay gets nothing"
  | "a request did its work more than once"
  | "a customer paid more than the work cost"
  | "a customer paid less than the work cost"
  | "credits stay aside after the work"
  | "the log and the balance do not agree";
