import type { Balance, State } from "@priemskiyyy/purse";

// `Object.entries` forgets which units there are.
export function showAll<Unit extends string>(balances: {
  [Name in Unit]: Balance;
}): Promise<{ [Name in Unit]: State }>;

export async function showAll(balances: {
  [unit: string]: Balance;
}): Promise<unknown> {
  const states = Object.entries(balances).map(
    async ([unit, balance]): Promise<[string, State]> => [
      unit,
      await balance.state(),
    ],
  );

  return Object.fromEntries(await Promise.all(states));
}
