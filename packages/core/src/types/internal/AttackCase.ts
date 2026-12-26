import type { Duration } from "src/types/Duration";

/** A customer with credits, the code under attack, and what came of it. */
export type AttackCase = {
  /** Sends a request. It ends when the code did, whether it threw or not. */
  send: (request: string) => Promise<void>;
  /** How often the work ran. */
  countRuns: () => number;
  /** What the customer paid, and what is still set aside. */
  look: () => Promise<{ paid: number; held: number }>;
  advance: (length: Duration) => void;
};
