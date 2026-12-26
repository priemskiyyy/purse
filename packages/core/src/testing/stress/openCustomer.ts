import { RICH } from "src/testing/rich";
import type { Balance } from "src/types/Balance";
import type { StressCustomer } from "src/types/internal/StressCustomer";

/** Every second one can pay for half of their work only, so that many ask for the last units at the same time. */
export const openCustomer = async <Tx>(
  credits: Balance<Tx>,
  { index, requests, cost }: { index: number; requests: number; cost: number },
): Promise<StressCustomer<Tx>> => {
  const isRich = index % 2 === 0;
  const left = await credits.left();

  const countGift = () => {
    if (isRich) {
      return RICH;
    }

    if (left === "unlimited") {
      return 0;
    }

    // What the plan gives is part of it, or nobody would be poor.
    return Math.max(0, Math.ceil(requests / 2) * cost - left);
  };

  await credits.give(countGift(), { for: "gift:stress", until: null });

  return { credits, isRich, runs: new Map() };
};
