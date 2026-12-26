import type { Grant } from "src/types/Grant";

/** A grant that ended or was paid back takes nothing any more, and gives nothing. */
export const isOver = ({ until, isTaken }: Grant, now: number) => {
  if (isTaken) {
    return true;
  }

  return until !== null && until <= now;
};
