import { parseArgs } from "node:util";
import { CommandError } from "src/utils/internal/CommandError";
import { toMessage } from "src/utils/internal/toMessage";

const text = { type: "string" } satisfies { type: "string" };

const flag = { type: "boolean", default: false } satisfies {
  type: "boolean";
  default: boolean;
};

/** Takes apart what somebody typed. A word that nobody knows is a mistake, and not something to look over. */
export const readWords = (args: string[]) => {
  try {
    const { positionals, values } = parseArgs({
      args,
      allowPositionals: true,
      options: {
        for: text,
        until: text,
        before: text,
        limit: text,
        times: text,
        "at-once": text,
        customers: text,
        yes: { type: "boolean" },
        config: text,
        // Not `--env-file`: Node takes that one for itself, wherever it stands.
        env: text,
        json: flag,
        help: flag,
      },
    });

    const { config, env, json, help, ...flags } = values;

    return {
      words: positionals,
      flags,
      files: { config, env },
      isJson: json,
      isHelp: help,
    };
  } catch (error) {
    throw new CommandError(toMessage(error), { cause: error });
  }
};
