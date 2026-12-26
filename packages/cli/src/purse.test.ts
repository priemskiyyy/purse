import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { schema } from "@priemskiyyy/purse-postgres";
import postgresjs from "postgres";
import { afterAll, beforeAll, expect, it } from "vitest";

const readServer = () => {
  const { DATABASE_URL: url } = process.env;

  if (url === undefined) {
    throw new Error(
      "The tests need a PostgreSQL. `pnpm test:unit` starts one, or set DATABASE_URL to yours. They make databases of their own there, named purse_test_..., and touch no other.",
    );
  }

  return url;
};

const DATABASE = "purse_test_cli";
const url = new URL(readServer());
const server = postgresjs(url.href, { max: 1, onnotice: () => {} });

url.pathname = `/${DATABASE}`;

const sql = postgresjs(url.href, { max: 1, onnotice: () => {} });

const readFile = (file: string) =>
  fileURLToPath(new URL(file, import.meta.url));

const toCommand = (line: string) => [
  process.execPath,
  "--import",
  readFile("../../../scripts/resolve-sources.mjs"),
  readFile("./purse.ts"),
  ...line.split(" "),
];

/** Runs the program itself, as somebody does in the folder of the app. */
const type = (line: string, folder = "./testing/shop") =>
  new Promise<string[]>((resolve) => {
    const [program = "", ...words] = toCommand(line);

    const child = execFile(
      program,
      words,
      {
        cwd: readFile(folder),
        env: { ...process.env, SHOP_DATABASE: url.href },
      },
      (_, stdout, stderr) => {
        resolve([
          `${stdout}${stderr}`.trimEnd(),
          `ends with ${child.exitCode}`,
        ]);
      },
    );
  });

beforeAll(async () => {
  await server.unsafe(`drop database if exists ${DATABASE} with (force)`);
  await server.unsafe(`create database ${DATABASE}`);
  await sql.unsafe(schema);
});

afterAll(async () => {
  await sql.end();
  await server.unsafe(`drop database if exists ${DATABASE} with (force)`);
  await server.end();
});

it("works in the folder of an app, on its database", async () => {
  expect(await type("give user:ada credits 100 --for support:42")).toEqual([
    "given, never ends: 120 left.",
    "ends with 0",
  ]);
  expect(await type("give user:ada credits 100 --for support:42")).toEqual([
    "that was given before, so nothing changed.",
    "ends with 0",
  ]);

  const [shown] = await type("show user:ada");

  expect(shown).toMatch(
    /^credits: 120 left\n {2}20 of 20 {4}allow:\S+ +until \S+ 00:00 UTC\n {2}100 of 100 {2}support:42 +never ends\nexports: 0 left$/,
  );

  const [json = ""] = await type("show user:ada --json");

  expect(JSON.parse(json)).toMatchObject({ credits: { left: 120 } });
  expect(await type("take user:ada credits --for support:42")).toEqual([
    "100 taken.",
    "ends with 0",
  ]);
  expect(await type("tidy 90d")).toEqual([
    "0 forgotten. The log stays.",
    "ends with 0",
  ]);
  expect(await type("check")).toEqual([
    "Every account is right.",
    "ends with 0",
  ]);

  await sql`update purse_grants set "left" = 1 where name like 'allow:%'`;

  expect(await type("check")).toEqual([
    "user:ada credits: the log says 20, and 1 are there.",
    "ends with 1",
  ]);
}, 60_000);

it("reads what stands in a file, and says so when a variable is missing", async () => {
  const [missing = "", end] = await type("check", "./testing/env");

  expect(missing).toContain("purse.config.ts cannot be loaded: SHOP_NAME");
  expect(missing).toContain("--env .env");
  expect(end).toBe("ends with 2");
  expect(await type("check --env shop.env", "./testing/env")).toEqual([
    "Every account is right.",
    "ends with 0",
  ]);

  const [away = ""] = await type("check --env no.env", "./testing/env");

  expect(away).toContain("purse: no.env cannot be read: ENOENT");
}, 60_000);

it("does not mind when nobody reads on", async () => {
  const { stderr } = await promisify(execFile)(
    "bash",
    ["-c", `set -o pipefail; "$0" "$@" | true`, ...toCommand("show user:ada")],
    {
      cwd: readFile("./testing/shop"),
      env: { ...process.env, SHOP_DATABASE: url.href },
    },
  );

  expect(stderr).toBe("");
}, 60_000);

it("says what is missing when it cannot run", async () => {
  await sql`alter table purse_accounts rename to purse_away`;

  const [none = ""] = await type("show user:ada");

  await sql`alter table purse_away rename to purse_accounts`;

  expect(none).toContain('relation "purse_accounts" does not exist');
  expect(none).toContain("The tables of Purse are not there.");
  expect(await type("check", "./testing")).toEqual([
    "purse: there is no purse.config.ts in this folder. `purse --help` shows one.",
    "ends with 2",
  ]);
  // Somebody that no other test knows, so the order of the tests does not matter.
  expect(
    await type("show user:bob --config shop/purse.config.ts", "./testing"),
  ).toEqual([expect.stringMatching(/^credits: 20 left\n/), "ends with 0"]);
  expect(await type("check --config nothing.ts")).toEqual([
    "purse: there is no nothing.ts in this folder. `purse --help` shows one.",
    "ends with 2",
  ]);
}, 60_000);
