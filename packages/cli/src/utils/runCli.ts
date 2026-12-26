import { COMMANDS } from "src/commands/commands";
import type { Answer } from "src/types/internal/Answer";
import type { Command } from "src/types/internal/Command";
import type { Flags } from "src/types/internal/Flags";
import type { Terminal } from "src/types/internal/Terminal";
import { clean } from "src/utils/internal/clean";
import { CommandError } from "src/utils/internal/CommandError";
import { createHelp } from "src/utils/internal/createHelp";
import { readConfig } from "src/utils/internal/readConfig";
import { readWords } from "src/utils/internal/readWords";
import { toJson } from "src/utils/internal/toJson";
import { toMessage } from "src/utils/internal/toMessage";

/** Refuses what this command does not know, instead of doing something else than was asked. */
const checkWords = (
  { usage, words: count, flags: known }: Command,
  { words, flags }: { words: string[]; flags: Flags },
) => {
  const others = Object.keys(flags).filter(
    (name) => !known.some((one) => one === name),
  );

  if (words.length !== count || others.length > 0) {
    throw new CommandError(`write it like this: purse ${usage}`);
  }
};

const say = (
  { value, lines }: Answer,
  { terminal, isJson }: { terminal: Terminal; isJson: boolean },
) => {
  if (isJson) {
    terminal.say(toJson(value));

    return;
  }

  for (const line of lines) {
    terminal.say(clean(line));
  }
};

const run = async (args: string[], terminal: Terminal) => {
  const { words, flags, files, isJson, isHelp } = readWords(args);
  const [name, ...rest] = words;

  if (isHelp || name === undefined) {
    terminal.say(createHelp());

    return 0;
  }

  const command = COMMANDS.get(name);

  if (command === undefined) {
    throw new CommandError(
      `there is no command "${name}". There is ${[...COMMANDS.keys()].join(", ")}.`,
    );
  }

  checkWords(command, { words: rest, flags });

  const { purse, close } = readConfig(await terminal.load(files));

  try {
    const answer = await command.run({ purse, flags, words: rest });

    say(answer, { terminal, isJson });

    if (answer.isFine) {
      return 0;
    }

    return 1;
  } finally {
    await close?.();
  }
};

const HINT =
  "The tables of Purse are not there. `schema` of your store has them: run it in a migration, or once by hand.";

/** Says what to do where the database only says what it does not find. */
const explain = (message: string) => {
  if (/relation "purse_\w+" does not exist/.test(message)) {
    return `${message}\n${HINT}`;
  }

  return message;
};

/** Does what somebody typed, and answers with the code that the process ends with: 0 is fine, 1 is something to look at, and 2 is a command that could not run. */
export const runCli = async (args: string[], terminal: Terminal) => {
  try {
    return await run(args, terminal);
  } catch (error) {
    const message = explain(toMessage(error).replace(/^Purse: /, ""));

    terminal.complain(`purse: ${message.split("\n").map(clean).join("\n")}`);

    return 2;
  }
};
