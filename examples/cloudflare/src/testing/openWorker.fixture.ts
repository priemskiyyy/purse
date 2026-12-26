import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { builtinModules } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";
import { schema } from "@priemskiyyy/purse-postgres";
import { Client } from "pg";
import { build } from "rolldown";
import { esmExternalRequirePlugin } from "rolldown/plugins";
import workerd from "workerd";

const DATABASE = "purse_test_cloudflare";

const runOn = async (connectionString: string, statements: string[]) => {
  const client = new Client({ connectionString });

  await client.connect();

  for (const statement of statements) {
    await client.query(statement);
  }

  await client.end();
};

const createDatabase = async () => {
  const { DATABASE_URL: server } = process.env;

  if (server === undefined) {
    throw new Error("`pnpm test:unit` starts a PostgreSQL for this.");
  }

  await runOn(server, [
    `drop database if exists ${DATABASE} with (force)`,
    `create database ${DATABASE}`,
  ]);

  const url = new URL(server);

  url.pathname = `/${DATABASE}`;
  await runOn(url.href, [schema]);

  return url.href;
};

const LONG_NAMES = new Map(
  builtinModules.map((name): [string, string] => [name, `node:${name}`]),
);

/** What `wrangler` makes of an app: one file, with the parts of the clients that are for Cloudflare. Only what the runtime brings is not in it, and that wants the long names of Node's modules. */
const bundle = (file: string) =>
  build({
    input: fileURLToPath(new URL("../worker.ts", import.meta.url)),
    output: {
      file,
      format: "esm",
      paths: (name) => LONG_NAMES.get(name) ?? name,
    },
    tsconfig: fileURLToPath(new URL("../../tsconfig.json", import.meta.url)),
    resolve: { conditionNames: ["workerd", "worker", "default"] },
    // pg asks for `pg-native` only when somebody wants it.
    external: [/^cloudflare:/, "pg-native"],
    plugins: [
      esmExternalRequirePlugin({ external: [/^node:/, ...builtinModules] }),
    ],
    logLevel: "warn",
  });

/** The first thing that `workerd` tells is where it listens. */
const readPort = async (told: unknown) => {
  if (!(told instanceof Readable)) {
    throw new Error("`workerd` has no channel to tell where it listens.");
  }

  for await (const line of createInterface(told)) {
    const [, port] = /"port":(\d+)/.exec(line) ?? [];

    if (port !== undefined) {
      return port;
    }
  }

  throw new Error("`workerd` did not start.");
};

/** Runs the app in `workerd`, the program that Cloudflare runs it in, over a new and empty database. */
export const openWorker = async () => {
  const connectionString = await createDatabase();
  const home = await mkdtemp(path.join(tmpdir(), "purse-cloudflare-"));

  await bundle(path.join(home, "worker.js"));

  const binding = JSON.stringify(JSON.stringify({ connectionString }));

  await writeFile(
    path.join(home, "config.capnp"),
    `using Workerd = import "/workerd/workerd.capnp";

const config :Workerd.Config = (
  services = [
    (name = "app", worker = .app),
    (name = "network", network = (allow = ["public", "private"])),
  ],
  sockets = [(name = "http", address = "127.0.0.1:0", http = (), service = "app")],
);

const app :Workerd.Worker = (
  modules = [(name = "worker.js", esModule = embed "worker.js")],
  compatibilityDate = "2026-06-01",
  compatibilityFlags = ["nodejs_compat"],
  bindings = [(name = "DB", json = ${binding})],
  globalOutbound = "network",
);
`,
  );

  const child = spawn(
    workerd,
    ["serve", path.join(home, "config.capnp"), "--control-fd=3"],
    { stdio: ["ignore", "inherit", "inherit", "pipe"] },
  );

  const stop = () => {
    child.kill();
  };

  process.once("exit", stop);

  const url = `http://127.0.0.1:${await readPort(child.stdio[3])}`;

  return {
    ask: (
      user: string,
      method: string,
      address: string,
      signal: AbortSignal | null = null,
    ) =>
      fetch(`${url}${address}`, {
        method,
        headers: { "x-user": user },
        signal,
      }),
    close: async () => {
      process.off("exit", stop);
      stop();
      await once(child, "exit");
      await rm(home, { recursive: true });
    },
  };
};
