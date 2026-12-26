import type { Units } from "src/types/Units";

/**
 * All that there is to show about one balance.
 *
 * @example
 * ```ts
 * const { left, held, grants, holds }: State = await credits.state();
 * ```
 */
export type State = {
  left: Units;
  held: number;
  /** What there is. What ends first comes first, and is spent first. */
  grants: { for: string; units: number; left: number; until: Date | null }[];
  /** Work under way. */
  holds: { for: string; most: number; until: Date }[];
};
