import type { Answer } from "src/types/internal/Answer";
import type { AnyPurse } from "src/types/internal/AnyPurse";
import type { Flags } from "src/types/internal/Flags";

export type Command = {
  usage: string;
  about: string;
  /** How many words it needs. More of them are a mistake, and might be one that costs something. */
  words: number;
  flags: (keyof Flags)[];
  run: (given: {
    purse: AnyPurse;
    words: string[];
    flags: Flags;
  }) => Promise<Answer>;
};
