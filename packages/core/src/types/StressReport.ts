import type { StressFinding } from "src/types/StressFinding";

/**
 * How it went when many asked at the same time.
 *
 * @example
 * ```ts
 * const { findings, problems, perSecond }: StressReport = await stress(act, options);
 * ```
 */
export type StressReport = {
  /** What is wrong with the books. Empty is good. */
  findings: StressFinding[];
  /** What your code threw, the most frequent first. Work that broke on purpose is not here. */
  problems: { message: string; times: number }[];
  /** How often your code was asked, double clicks included. */
  sent: number;
  /** How many requests got their work. */
  worked: number;
  seconds: number;
  /** How many were answered in one second. */
  perSecond: number;
  /** Milliseconds that a request waited beside its work: at most so many for 50, 95 and 99 of 100. */
  waited: { p50: number; p95: number; p99: number };
};
