import type { Account } from "src/types/Account";

/** Somebody who was never seen before. */
export const emptyAccount: Account = { grants: [], holds: [], order: 0 };
