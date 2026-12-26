import type { Balance } from "src/types/Balance";

/** Somebody that `stress` made up. */
export type StressCustomer<Tx> = {
  credits: Balance<Tx>;
  /** Can pay for everything that they ask for. */
  isRich: boolean;
  /** How often the work of each request came to its end. */
  runs: Map<string, number>;
};
