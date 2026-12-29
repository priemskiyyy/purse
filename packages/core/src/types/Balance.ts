import type { Already } from "src/types/Already";
import type { Charged } from "src/types/Charged";
import type { Cost } from "src/types/Cost";
import type { Duration } from "src/types/Duration";
import type { Given } from "src/types/Given";
import type { Held } from "src/types/Held";
import type { NoOther } from "src/types/internal/NoOther";
import type { OverOf } from "src/types/internal/OverOf";
import type { RunningOf } from "src/types/internal/RunningOf";
import type { LogEntry } from "src/types/LogEntry";
import type { Name } from "src/types/Name";
import type { Opened } from "src/types/Opened";
import type { Refunded } from "src/types/Refunded";
import type { Released } from "src/types/Released";
import type { Running } from "src/types/Running";
import type { Short } from "src/types/Short";
import type { Spend } from "src/types/Spend";
import type { State } from "src/types/State";
import type { Taken } from "src/types/Taken";
import type { Units } from "src/types/Units";
import type { Used } from "src/types/Used";
import type { Work } from "src/types/Work";

/**
 * The credits of one owner. A function of yours that spends takes a `Balance`, and `Balance<Tx>` when it also gives a `tx`: the transaction of your own client. With it, a change is saved together with your rows, or not at all.
 *
 * @example
 * ```ts
 * const { credits } = purse.for({ type: "user", id: user.id });
 *
 * const left = await credits.left();
 * ```
 */
export type Balance<Tx = never> = {
  /** Writes nothing, and does not wait for whoever changes this balance now. */
  left: () => Promise<Units>;
  /** Everything for a screen. It waits for nobody and writes nothing either. */
  state: () => Promise<State>;

  spend: Spend;
  /** An answer piece by piece. Whoever leaves in the middle pays for what was made until then. */
  stream: <Value, const Options extends Work & { most: number }>(
    options: Options & NoOther<Options, Work & { most: number }>,
    work: (cost: Cost) => AsyncIterable<Value>,
  ) => Promise<Opened<Value> | Short | Running | Already | OverOf<Options>>;

  /** For work that starts here and ends somewhere else. Asked again, it is the same hold with a new time, so a job that is tried again goes on. With `isAlone` it says `running` instead. */
  hold: <
    const Options extends Work & { most: number; isAlone?: boolean; tx?: Tx },
  >(
    options: Options &
      NoOther<Options, Work & { most: number; isAlone?: boolean; tx?: Tx }>,
  ) => Promise<Held | Short | Already | OverOf<Options> | RunningOf<Options>>;
  charge: (options: { for: Name; used: number; tx?: Tx }) => Promise<Charged>;
  /** The work did not happen, and may be tried again under its name. */
  release: (options: { for: Name; tx?: Tx }) => Promise<Released>;
  /** The work was paid, and was no good. */
  refund: (options: { for: Name; tx?: Tx }) => Promise<Refunded>;

  /** A purchase or a present, once under its name. `until: null` never ends. */
  give: (
    units: number,
    options: { for: Name; until: Date | number | null; tx?: Tx },
  ) => Promise<Given>;
  /** A purchase was paid back. */
  take: (options: { for: Name; tx?: Tx }) => Promise<Taken>;

  /** Everything that happened, the newest first. Give the `id` of the last line as `before` to read on. */
  log: (page?: { limit?: number; before?: string }) => Promise<LogEntry[]>;
  /** What was used, by day and by kind, for a chart. */
  used: (options: { last: Duration }) => Promise<Used[]>;
};
