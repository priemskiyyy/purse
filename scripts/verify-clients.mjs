import { execFileSync, spawnSync } from "node:child_process";
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { workspace } from "./packages.mjs";

// The workspace has one version of each client. This runs the same tests with others that the READMEs name, in a copy: `oldest`, or `next` for what is not finished yet.

const RUNS = {
  oldest: {
    versions: {
      "@electric-sql/pglite": "0.3.0",
      "drizzle-orm": "0.44.0",
      effect: "4.0.0",
      hono: "4.10.0",
      kysely: "0.28.11",
      pg: "8.11.0",
      postgres: "4.0.0",
    },
    packages: ["packages/postgres", "packages/effect", "packages/hono"],
    tests: ["proofs/src/postgres/killed"],
  },
  next: {
    versions: { "drizzle-orm": "1.0.0-rc.6" },
    packages: ["packages/postgres"],
    tests: [],
  },
};

const [, , name = ""] = process.argv;

if (!Object.hasOwn(RUNS, name)) {
  console.error(`Say which clients: ${Object.keys(RUNS).join(" or ")}.`);
  process.exit(1);
}

const { versions, packages, tests } = RUNS[name];
const manifests = [...packages, "proofs"];

const readManifest = (root, folder) =>
  JSON.parse(readFileSync(path.join(root, folder, "package.json"), "utf8"));

const pickVersions = ({ devDependencies }) =>
  Object.entries(versions).filter(([client]) => client in devDependencies);

for (const folder of packages) {
  const readme = readFileSync(
    path.join(workspace, folder, "README.md"),
    "utf8",
  );

  for (const [client, version] of pickVersions(
    readManifest(workspace, folder),
  )) {
    if (!readme.includes(` ${version}`)) {
      console.error(`${folder}/README.md does not name ${client} ${version}.`);
      process.exit(1);
    }
  }
}

const copy = mkdtempSync(path.join(tmpdir(), `purse-${name}-`));

const files = execFileSync(
  "git",
  ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
  { cwd: workspace, encoding: "utf8" },
);

const run = (...command) => {
  const { status } = spawnSync("pnpm", command, {
    cwd: copy,
    stdio: "inherit",
  });

  if (status !== 0) {
    throw new Error(`pnpm ${command.join(" ")} ends with ${status}.`);
  }
};

try {
  for (const file of files.split("\0").filter((each) => each !== "")) {
    cpSync(path.join(workspace, file), path.join(copy, file));
  }

  for (const folder of manifests) {
    const manifest = readManifest(copy, folder);

    const devDependencies = {
      ...manifest.devDependencies,
      ...Object.fromEntries(pickVersions(manifest)),
    };

    writeFileSync(
      path.join(copy, folder, "package.json"),
      JSON.stringify({ ...manifest, devDependencies }),
    );
  }

  run("install", "--no-frozen-lockfile", "--silent");
  run("--silent", "build");

  for (const folder of packages) {
    run("exec", "tsc", "--noEmit", "-p", folder);
  }

  run("exec", "vitest", "run", ...packages, ...tests);
  console.log(
    `Purse works with ${Object.entries(versions)
      .map(([client, version]) => `${client} ${version}`)
      .join(", ")}.`,
  );
} finally {
  rmSync(copy, { recursive: true, force: true });
}
