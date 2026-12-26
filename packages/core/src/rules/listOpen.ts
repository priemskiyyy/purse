import { compareDues } from "src/rules/compareDues";
import type { Account } from "src/types/Account";

export const listOpen = ({ holds }: Account) =>
  holds.filter(({ closed }) => closed === null).toSorted(compareDues);
