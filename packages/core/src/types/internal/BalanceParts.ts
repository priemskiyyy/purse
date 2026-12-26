import type { Books } from "src/types/internal/Books";
import type { Units } from "src/types/Units";
import type { createLetGo } from "src/utils/internal/createLetGo";
import type { createPay } from "src/utils/internal/createPay";
import type { createReserve } from "src/utils/internal/createReserve";

/** What work is made of. */
export type BalanceParts<Tx> = Books<Tx> & {
  reserve: ReturnType<typeof createReserve<Tx>>;
  pay: ReturnType<typeof createPay<Tx>>;
  letGo: ReturnType<typeof createLetGo<Tx>>;
  left: () => Promise<Units>;
};
