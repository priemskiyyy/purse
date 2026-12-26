import type { State, Used } from "@priemskiyyy/purse";
import type { Command } from "src/types/internal/Command";
import { alignColumns } from "src/utils/internal/alignColumns";
import { formatEnd } from "src/utils/internal/formatEnd";
import { readOwner } from "src/utils/internal/readOwner";

const describeLeft = (unit: string, { left, held }: State) => {
  const words = left === "unlimited" ? "unlimited" : `${left} left`;

  if (held === 0) {
    return `${unit}: ${words}`;
  }

  return `${unit}: ${words}, ${held} held`;
};

const describeUsed = (used: Used[]) => {
  if (used.length === 0) {
    return [];
  }

  const kinds = Map.groupBy(used, ({ kind }) => kind);

  const sums = [...kinds].map(
    ([kind, days]) =>
      `${kind} ${days.reduce((sum, { units }) => sum + units, 0)}`,
  );

  return [`  used in 30 days: ${sums.join(", ")}`];
};

const describe = ([unit, { used, ...state }]: [
  string,
  State & { used: Used[] },
]) => {
  const grants = state.grants.map(({ for: name, units, left, until }) => [
    `  ${left} of ${units}`,
    name,
    formatEnd(until),
  ]);

  const holds = state.holds.map(({ for: name, most, until }) => [
    `  holds ${most}`,
    name,
    formatEnd(until),
  ]);

  return [
    describeLeft(unit, state),
    ...alignColumns([...grants, ...holds]),
    ...describeUsed(used),
  ];
};

export const show: Command = {
  usage: "show user:ada",
  about: "What somebody has, holds and used.",
  words: 1,
  flags: [],
  run: async ({ purse, words: [who] }) => {
    const balances = Object.entries(purse.for(readOwner(who)));

    const all = await Promise.all(
      balances.map(
        async ([unit, balance]): Promise<
          [string, State & { used: Used[] }]
        > => {
          const state = await balance.state();
          const used = await balance.used({ last: "30d" });

          return [unit, { ...state, used }];
        },
      ),
    );

    return {
      value: Object.fromEntries(all),
      lines: all.flatMap(describe),
      isFine: true,
    };
  },
};
