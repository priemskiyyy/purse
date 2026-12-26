import type { Account } from "src/types/Account";

export const sumLeft = ({ grants }: Account) =>
  grants.reduce((total, { left }) => total + left, 0);
