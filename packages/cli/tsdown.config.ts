import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/index.ts", "src/purse.ts"],
  format: ["esm"],
  target: "es2023",
  platform: "node",
  // The package is ESM by its type, so `bin` can name a plain .js file.
  fixedExtension: false,
  dts: true,
  unbundle: true,
  clean: true,
  sourcemap: true,
});
