import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SIBLINGS = {
  "@priemskiyyy/relay": "packages/core",
  "@priemskiyyy/dock": "packages/dock",
  "@priemskiyyy/relay-postgres": "packages/postgres",
};

const [checkout] = process.argv.slice(2);

if (checkout === undefined) {
  console.error("Usage: node scripts/refresh-siblings.mjs <relay checkout>");
  process.exit(2);
}

const root = fileURLToPath(new URL("../", import.meta.url));
const vendor = path.join(root, "vendor");

const run = (file, args, cwd) =>
  execFileSync(file, args, { cwd, encoding: "utf8" }).trim();

const changes = run("git", ["status", "--porcelain"], checkout);

if (changes !== "") {
  console.error(`The checkout has changes that no commit names:\n${changes}`);
  process.exit(1);
}

mkdirSync(vendor, { recursive: true });
run("pnpm", ["install", "--frozen-lockfile"], checkout);
run("pnpm", ["build"], checkout);

const files = Object.entries(SIBLINGS).map(([name, directory]) => {
  const cwd = path.join(checkout, directory);
  const output = run("pnpm", ["pack", "--pack-destination", vendor], cwd);
  const packed = output.split("\n").at(-1);
  const file = `${name.replace("@", "").replace("/", "-")}.tgz`;

  renameSync(path.resolve(cwd, packed), path.join(vendor, file));

  return `| \`${name}\` | \`${file}\` |`;
});

const commit = run("git", ["rev-parse", "HEAD"], checkout);
const date = run("git", ["show", "-s", "--format=%cs", "HEAD"], checkout);
const readme = path.join(vendor, "README.md");
const [introduction] = readFileSync(readme, "utf8").split("\n## Packed\n");

writeFileSync(
  readme,
  [
    introduction,
    "\n## Packed\n",
    `\nFrom commit \`${commit}\` of ${date}.\n\n`,
    "| Package | File |\n| --- | --- |\n",
    `${files.join("\n")}\n`,
  ].join(""),
);

run("pnpm", ["exec", "prettier", "--write", readme], root);
run("pnpm", ["install", "--no-frozen-lockfile"], root);
console.log(`Packed ${files.length} packages from ${commit}.`);
