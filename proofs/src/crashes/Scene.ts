import type { CrashPoint } from "src/crashes/CrashPoint";

/** One thing that happens to a customer with little to spend. */
export type Scene =
  | {
      kind: "send";
      request: "r1" | "r2" | "r3";
      /** `spend` does it in one call. A job holds, works and charges, and holds again when it is tried again. */
      path: "spend" | "job";
      works: boolean;
      /** Nobody can tell a server that is dead from one that is only slow. */
      stops: CrashPoint | null;
    }
  /** A server that everybody took for dead goes on where it was. */
  | { kind: "wake"; which: number }
  | { kind: "pass"; minutes: number };
