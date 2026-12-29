import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import ts from "typescript";
import { assertReleasable } from "./assertReleasable.mjs";
import { packages, workspace } from "./packages.mjs";

// Builds and packs every package as it would be published, installs the tarballs into an empty app, and uses them there.

const artifacts = path.join(workspace, ".artifacts");
const consumer = mkdtempSync(path.join(tmpdir(), "purse-consumer-"));

const run = (command, args, cwd = consumer) => {
  try {
    return execFileSync(command, args, {
      cwd,
      encoding: "utf8",
      stdio: "pipe",
    });
  } catch (error) {
    throw new Error(
      `${command} ${args.join(" ")} failed:\n${error.stdout}\n${error.stderr}`,
      { cause: error },
    );
  }
};

const { engines } = JSON.parse(
  readFileSync(path.join(workspace, "package.json"), "utf8"),
);

/** Whether what is installed there is what the packages ask for. Otherwise a wrong range shows only at somebody else. */
const verifyPeers = () => {
  const { status, stdout } = spawnSync("npm", ["ls", "--json", "--all"], {
    cwd: consumer,
    encoding: "utf8",
  });

  const { problems = [] } = JSON.parse(stdout);

  // They were copied there and not installed, so they are extraneous.
  const wrong = problems.filter((problem) => !/^extraneous:/.test(problem));

  assert.deepEqual(wrong, [], `npm ls (${status}) finds a wrong peer`);
};

const FORBIDDEN = [ts.SyntaxKind.AnyKeyword, ts.SyntaxKind.ReadonlyKeyword];

// The compiler copies what `Data.TaggedError` of Effect gives into the declaration of each error. Its `any` is Effect's, and what stands behind it says what the error has.
const EFFECT_BASE =
  /^declare const \w+_base: new <A extends Record<string, any> = \{\}>/;

const verifyDeclaration = (file) => {
  const source = ts.createSourceFile(
    file,
    readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
  );

  const visit = (node) => {
    if (
      ts.isVariableStatement(node) &&
      EFFECT_BASE.test(node.getText(source))
    ) {
      return;
    }

    // `-readonly` takes one away.
    if (ts.isMappedTypeNode(node)) {
      assert(
        node.readonlyToken === undefined ||
          node.readonlyToken.kind === ts.SyntaxKind.MinusToken,
        `${file} adds readonly`,
      );
    }

    assert(
      !FORBIDDEN.includes(node.kind),
      `${file} exposes ${ts.SyntaxKind[node.kind]}`,
    );
    ts.forEachChild(node, visit);
  };

  visit(source);
};

try {
  mkdirSync(artifacts, { recursive: true });
  run("pnpm", ["build"], workspace);

  const tarballs = packages.map(({ directory, manifest }) => {
    const root = path.join(workspace, directory);

    // The first version is published by hand, and only this looks at it before.
    if (manifest.version !== "0.0.0") {
      assertReleasable({ directory, manifest });
    }

    run("pnpm", ["exec", "publint", "--strict", directory], workspace);

    // pnpm writes the real version where the workspace says `workspace:`, as it does when it publishes.
    const packed = JSON.parse(
      run("pnpm", ["pack", "--json", "--pack-destination", artifacts], root),
    );

    const files = packed.files.map((file) => file.path);

    const commands = Object.values(manifest.bin ?? {}).map((file) =>
      file.replace("./", ""),
    );

    const entries = ["dist/index.js", "dist/index.d.ts", ...commands];

    // What an agent reads belongs to the version that is installed.
    const guides = manifest.files.includes("agent") ? ["agent/SKILL.md"] : [];

    // Noon is built in, and its license has to go along with every copy.
    const licenses = manifest.devDependencies?.["@priemskiyyy/noon"]
      ? ["dist/noon/LICENSE"]
      : [];

    for (const required of [
      "README.md",
      "LICENSE",
      ...licenses,
      ...guides,
      ...entries,
    ]) {
      assert(files.includes(required), `${manifest.name} ships no ${required}`);
    }

    assert.deepEqual(
      files.filter((file) => file.includes("node_modules")),
      [],
      `${manifest.name} ships a part of another package`,
    );

    assert.deepEqual(
      files.filter((file) =>
        /^src\/|\.(?:test|fixture|contracts)\.|\/contracts\//.test(file),
      ),
      [],
      `${manifest.name} ships files that nobody needs`,
    );

    for (const field of ["dependencies", "optionalDependencies"]) {
      assert.equal(manifest[field], undefined, `${manifest.name} has ${field}`);
    }

    assert.deepEqual(
      manifest.engines,
      engines,
      `${manifest.name} does not name the versions of Node that CI runs`,
    );

    assert(
      manifest.scripts?.["lint:typescript"] !== undefined,
      `${manifest.name} has no lint:typescript, so nobody checks its types`,
    );

    for (const file of readdirSync(path.join(root, "dist"), {
      recursive: true,
    })) {
      const source = path.join(root, "dist", file);

      if (!/\.(?:js|d\.ts)$/.test(file)) {
        continue;
      }

      assert(
        !/from\s+["']src\//.test(readFileSync(source, "utf8")),
        `${file} kept the src alias`,
      );

      if (file.endsWith(".d.ts")) {
        verifyDeclaration(source);
      }
    }

    return packed.filename;
  });

  writeFileSync(
    path.join(consumer, "package.json"),
    JSON.stringify({ name: "consumer", private: true, type: "module" }),
  );
  // Nothing comes from the registry, so npm must not look for the peers either.
  run("npm", [
    "install",
    "--offline",
    "--legacy-peer-deps",
    "--no-audit",
    "--no-fund",
    ...tarballs,
  ]);

  // The app brings these itself, and here they are the copies of this workspace.
  for (const [name, directory] of [
    ["kysely", "packages/postgres"],
    ["drizzle-orm", "packages/postgres"],
    ["effect", "packages/effect"],
    ["hono", "packages/hono"],
    ["postgres", "packages/postgres"],
  ]) {
    cpSync(
      realpathSync(path.join(workspace, directory, "node_modules", name)),
      path.join(consumer, "node_modules", name),
      { recursive: true },
    );
  }

  verifyPeers();

  cpSync(
    path.join(workspace, "scripts/consumer/app.ts"),
    path.join(consumer, "app.ts"),
  );

  // The command reads these by itself, so they are not compiled.
  for (const file of ["purse.config.ts", "src/purse.ts"]) {
    cpSync(
      path.join(workspace, "scripts/consumer", file),
      path.join(consumer, file),
    );
  }

  for (const [file, project, skipLibCheck] of [
    ["app.ts", "tsconfig.json", false],
  ]) {
    writeFileSync(
      path.join(consumer, project),
      JSON.stringify({
        files: [file],
        compilerOptions: {
          strict: true,
          exactOptionalPropertyTypes: true,
          declaration: true,
          skipLibCheck,
          target: "es2023",
          module: "nodenext",
          lib: ["es2023", "dom"],
          types: [],
          // For the command, which finds `@/purse` as the app does.
          paths: { "@/*": ["./src/*"] },
        },
      }),
    );
  }

  for (const compiler of [
    "node_modules/.bin/tsc",
    "tools/typescript-7/node_modules/.bin/tsc",
  ]) {
    run(path.join(workspace, compiler), ["-p", "."]);
    assert.equal(run("node", ["app.js"]).trim(), "installed");
  }

  // As somebody types it, with the file that npm made for it.
  const purse = path.join(consumer, "node_modules/.bin/purse");

  assert.match(run(purse, ["--help"]), /^purse show user:ada\n/);
  assert.match(run(purse, ["show", "user:ada"]), /\b20\b/);
  assert.equal(run(purse, ["check"]).trim(), "Every account is right.");

  console.log(
    `${packages.length} packages: packed, installed, type-checked on TypeScript 6 and 7, and run on Node ${process.version}.`,
  );
} finally {
  rmSync(consumer, { recursive: true, force: true });
}
