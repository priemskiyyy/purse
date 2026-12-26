import type { Account } from "src/types/Account";

export const findHold = ({ holds }: Account, name: string) =>
  holds.find((hold) => hold.for === name);
