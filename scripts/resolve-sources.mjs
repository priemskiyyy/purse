import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// For a proof that starts a server of its own: `node --import scripts/resolve-sources.mjs file.ts`. Node takes the types away by itself, and here it learns that `src/one` is a file beside the one that asks. The packages themselves are read as they are built.

registerHooks({
  resolve: (specifier, context, next) => {
    if (!specifier.startsWith("src/") || context.parentURL === undefined) {
      return next(specifier, context);
    }

    const importer = fileURLToPath(context.parentURL);
    const home = importer.slice(0, importer.indexOf("/src/"));
    const file = path.join(home, `${specifier}.ts`);

    if (!existsSync(file)) {
      return next(specifier, context);
    }

    return next(pathToFileURL(file).href, context);
  },
});
