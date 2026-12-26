/** What everybody can see after one scene. */
export type Sight = {
  /** How the server ended that had its turn. `null` while it sleeps, or when there was none. */
  answer: object | null;
  left: number;
  held: number;
  /** How often work began, for each request. */
  runs: { [Request in "r1" | "r2" | "r3"]: number };
};
