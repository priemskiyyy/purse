import type { Balance } from "src/types/Balance";
import type { Cost } from "src/types/Cost";
import type { Done } from "src/types/Done";
import type { Held } from "src/types/Held";
import type { Reason } from "src/types/internal/Reason";
import type { Opened } from "src/types/Opened";
import type { Work } from "src/types/Work";

/** A `Balance` without what only the compiler knows: which answers are possible for these options. */
export type LooseBalance<Tx> = Omit<
  Balance<Tx>,
  "spend" | "stream" | "hold"
> & {
  spend: (
    options: Work & { cost?: number; most?: number },
    work: () => Promise<unknown>,
  ) => Promise<Done<unknown> | Reason>;
  stream: (
    options: Work & { most: number },
    work: (cost: Cost) => AsyncIterable<unknown>,
  ) => Promise<Opened<unknown> | Reason>;
  hold: (
    options: Work & {
      most: number;
      isAlone?: boolean | undefined;
      tx?: Tx | undefined;
    },
  ) => Promise<Held | Reason>;
};
