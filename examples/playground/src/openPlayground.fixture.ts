import { execFile, spawn } from "node:child_process";
import { once } from "node:events";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const readFile = (file: string) =>
  fileURLToPath(new URL(`../../../${file}`, import.meta.url));

const APP = readFile("examples/playground");

/** Starts the playground as `pnpm playground` does, and asks it only from outside. */
export const openPlayground = async () => {
  const child = spawn(process.execPath, [readFile("scripts/playground.mjs")], {
    // The channel closes when this process ends, however it ends, and the playground ends with it.
    stdio: ["ignore", "pipe", "inherit", "ipc"],
    env: { ...process.env, PLAYGROUND_PORT: "0" },
  });

  if (child.stdout === null) {
    throw new Error("The playground has no output to read.");
  }

  const lines = createInterface({ input: child.stdout });
  const found = new Map<string, string>();

  for await (const line of lines) {
    const [name = "", url = ""] = line.split(/\s+/);

    found.set(name, url);

    if (found.size === 2) {
      break;
    }
  }

  const door = found.get("playground");
  const database = found.get("database");

  if (door === undefined || database === undefined) {
    throw new Error("The playground did not start. Is everything built?");
  }

  const ask = (user: string, method: string, path: string, body?: object) =>
    fetch(`${door}${path}`, {
      method,
      headers: { "x-user": user, "content-type": "application/json" },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });

  return {
    database,
    ask,
    post: (user: string, path: string, body?: object) =>
      ask(user, "POST", path, body),
    kill: () => fetch(`${door}/play/kill`),
    crash: () => fetch(`${door}/play/crash`),
    /** Types `purse ...` in the folder of the app. */
    type: async (line: string) => {
      const command = [
        ...[readFile("packages/cli/dist/purse.js"), ...line.split(" ")],
      ];

      const options = {
        cwd: APP,
        env: { ...process.env, DATABASE_URL: database, NO_COLOR: "1" },
      };

      return promisify(execFile)(process.execPath, command, options).then(
        ({ stdout }) => ({ code: 0, said: stdout }),
        (error: { code: number; stdout: string; stderr: string }) => ({
          code: error.code,
          said: `${error.stdout}${error.stderr}`,
        }),
      );
    },
    close: async () => {
      child.kill("SIGTERM");
      await once(child, "exit");
    },
  };
};
