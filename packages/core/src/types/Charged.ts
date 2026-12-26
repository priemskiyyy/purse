import type { Units } from "src/types/Units";
import type { Warning } from "src/types/Warning";

/**
 * What came of a charge. It is final: asked again, it says the same and takes nothing more. `unknown` means that nothing was held under this name, or that somebody released it. What was only too late is still charged.
 *
 * @example
 * ```ts
 * const charged: Charged = {
 *   status: "charged",
 *   used: 12,
 *   lost: 0,
 *   left: 88,
 *   warning: null,
 * };
 * ```
 */
export type Charged =
  | {
      status: "charged";
      used: number;
      /** Used and not paid: more than what was held, or more than what was there when a late charge came. */
      lost: number;
      left: Units;
      warning: Warning;
    }
  | { status: "unknown" };
