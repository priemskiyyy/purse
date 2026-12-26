import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import type { Plugin } from "vitest/config";

// A specifier like `src/utils/Purse` belongs to the package whose `/src/` folder holds the importer. The proofs may also look inside of the core and the store.
const sources: Plugin = {
  name: "purse-package-sources",
  enforce: "pre",
  resolveId(specifier, importer) {
    if (!specifier.startsWith("src/") || importer === undefined) {
      return null;
    }

    const boundary = importer.indexOf("/src/");

    if (boundary < 0) {
      return null;
    }

    const home = importer.slice(0, boundary);

    const homes = home.endsWith("/proofs")
      ? [home, `${home}/../packages/core`, `${home}/../packages/postgres`]
      : [home];

    const files = homes.map((one) => path.resolve(one, `${specifier}.ts`));

    return files.find((file) => existsSync(file)) ?? null;
  },
};

const readSource = (file: string) =>
  fileURLToPath(new URL(file, import.meta.url));

export default defineConfig({
  plugins: [sources],
  // The tests of one package see the sources of the others, not what was built last.
  resolve: {
    alias: [
      {
        find: "@priemskiyyy/purse/testing",
        replacement: readSource("./packages/core/src/testing.ts"),
      },
      {
        find: /^@priemskiy{3}\/purse-(postgres|hono|effect|cli)$/,
        replacement: readSource("./packages/$1/src/index.ts"),
      },
      {
        find: /^@priemskiy{3}\/purse-postgres\/(\w+)$/,
        replacement: readSource("./packages/postgres/src/$1.ts"),
      },
      {
        find: "@priemskiyyy/purse",
        replacement: readSource("./packages/core/src/index.ts"),
      },
    ],
  },
  test: {
    globals: false,
    allowOnly: false,
    restoreMocks: true,
    projects: [
      {
        extends: true,
        test: {
          name: "core",
          include: ["packages/{core,hono,effect}/src/**/*.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "postgres",
          include: [
            "{packages/{postgres,cli},proofs,examples/*}/src/**/*.test.ts",
          ],
          globalSetup: "./scripts/vitest-postgres.mjs",
          // They open databases first, and PGlite is a whole PostgreSQL of its own.
          hookTimeout: 60_000,
        },
      },
    ],
  },
});
