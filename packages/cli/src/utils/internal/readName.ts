import type { Name } from "@priemskiyyy/purse";
import type { Flags } from "src/types/internal/Flags";
import { CommandError } from "src/utils/internal/CommandError";

const isName = (text: string): text is Name => /^[^:]+:[\s\S]+$/.test(text);

/** The name makes it safe to type the same command twice, so nothing happens without one. */
export const readName = ({ for: name }: Flags) => {
  if (name === undefined) {
    throw new CommandError("say what it is for, such as --for support:42.");
  }

  if (!isName(name)) {
    throw new CommandError(
      `"${name}" does not say what it is for. Write a kind and an id, such as support:42.`,
    );
  }

  return name;
};
