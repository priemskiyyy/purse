/** What somebody wants to have set aside. */
export type AskedHold = {
  for: string;
  most: number;
  /** When its server counts as dead. */
  due: number;
  /** `taken` is what this name used and holds in its period. */
  cap: { name: string; units: number; taken: number } | null;
  /** Refuses while the same work runs. Without it, the same work gets its hold again. */
  isAlone: boolean;
  isUnlimited: boolean;
};
