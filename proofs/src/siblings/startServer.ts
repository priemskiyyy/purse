import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import type { FilmPoint } from "src/siblings/FilmPoint";

const HOOKS = fileURLToPath(
  new URL("../../../scripts/resolve-sources.mjs", import.meta.url),
);

const FILE = fileURLToPath(new URL("film.worker.ts", import.meta.url));

/** Starts a server in a process of its own, which dies at this point. */
export const startServer = (url: string, dies: FilmPoint) =>
  spawn(process.execPath, ["--import", HOOKS, FILE], {
    stdio: ["ignore", "ignore", "inherit"],
    env: { ...process.env, DATABASE_URL: url, DIES: dies },
  });
