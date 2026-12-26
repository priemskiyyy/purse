import { release } from "src/rules/release";
import type { Books } from "src/types/internal/Books";
import type { Name } from "src/types/Name";
import { checkName } from "src/utils/internal/checkName";

/** Lets go of work that did not happen. With a `turn`, only if nobody else has the work by now. */
export const createLetGo =
  <Tx>({ change }: Books<Tx>) =>
  async (
    { for: name, tx }: { for: Name; tx?: Tx | undefined },
    turn: number | null,
  ) => {
    checkName(name);

    return change({ holds: [name] }, tx, (account, { now }) =>
      release(account, { for: name, turn }, now),
    );
  };
