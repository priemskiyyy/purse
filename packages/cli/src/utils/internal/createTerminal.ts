import { existsSync } from "node:fs";
import nodeModule from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { Terminal } from "src/types/internal/Terminal";
import { CommandError } from "src/utils/internal/CommandError";
import { createResolve } from "src/utils/internal/createResolve";
import { readAliases } from "src/utils/internal/readAliases";
import { toMessage } from "src/utils/internal/toMessage";

const NAMES = ["ts", "mts", "js", "mjs"].map((end) => `purse.config.${end}`);

const findConfig = (folder: string, wanted: string | undefined) => {
  if (wanted === undefined) {
    return NAMES.map((name) => path.join(folder, name)).find(existsSync);
  }

  return [path.resolve(folder, wanted)].find(existsSync);
};

/** Adds what stands in this file. What the environment has already stays, as with Node itself. */
const readEnvironment = (folder: string, file: string) => {
  try {
    process.loadEnvFile(path.resolve(folder, file));
  } catch (error) {
    throw new CommandError(`${file} cannot be read: ${toMessage(error)}`, {
      cause: error,
    });
  }
};

const load: (
  folder: string,
  files: Parameters<Terminal["load"]>[0],
) => Promise<unknown> = async (folder, { config: wanted, env }) => {
  const file = findConfig(folder, wanted);

  if (file === undefined) {
    throw new CommandError(
      `there is no ${wanted ?? "purse.config.ts"} in this folder. \`purse --help\` shows one.`,
    );
  }

  if (env !== undefined) {
    readEnvironment(folder, env);
  }

  // Bun reads the paths of a tsconfig itself. It has no `registerHooks`, so not even its name may be imported there.
  if (process.versions.bun === undefined) {
    const aliases = readAliases(path.dirname(file));

    nodeModule.registerHooks({ resolve: createResolve(aliases) });
  }

  try {
    const config: unknown = await import(pathToFileURL(file).href);

    return config;
  } catch (error) {
    throw new CommandError(
      `${path.basename(file)} cannot be loaded: ${toMessage(error)}\nIf it misses what stands in a file, name it: --env .env\nIf your app needs more than Node to run, such as tsx, say so: NODE_OPTIONS="--import tsx" npx purse ...`,
      { cause: error },
    );
  }
};

/** The real terminal, and the app in this folder. */
export const createTerminal = (folder: string): Terminal => ({
  say: (line) => {
    process.stdout.write(`${line}\n`);
  },
  complain: (line) => {
    process.stderr.write(`${line}\n`);
  },
  load: (files) => load(folder, files),
});
