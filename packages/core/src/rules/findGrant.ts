import type { Account } from "src/types/Account";

export const findGrant = ({ grants }: Account, name: string) =>
  grants.find((grant) => grant.for === name);
