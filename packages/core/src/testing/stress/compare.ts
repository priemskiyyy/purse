import { recount } from "src/testing/stress/recount";
import type { Balance } from "src/types/Balance";

const look = async <Tx>(credits: Balance<Tx>) => {
  // Nothing has this name. But a call that may change something writes down what the plan gives by now, and so it is in the log.
  await credits.release({ for: "stress:look" });

  const { left, held } = await credits.state();
  const { there, paid } = await recount(credits);

  return { held, paid, isSame: left === "unlimited" || left + held === there };
};

/** The balance beside its log. A month may end between the two questions, so it asks once more before it says that they differ. */
export const compare = async <Tx>(credits: Balance<Tx>) => {
  const first = await look(credits);

  if (first.isSame) {
    return first;
  }

  return look(credits);
};
