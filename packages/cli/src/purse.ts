#!/usr/bin/env node
import { createTerminal } from "src/utils/internal/createTerminal";
import { runCli } from "src/utils/runCli";

// Whoever reads may have seen enough, as `purse log ... | head` has. The command still ends with its own code.
process.stdout.on("error", (error: Error) => {
  if (!("code" in error) || error.code !== "EPIPE") {
    throw error;
  }
});

const code = await runCli(process.argv.slice(2), createTerminal(process.cwd()));

// A client that nobody closes keeps its connections open, and they would keep the process.
process.stdout.write("", () => {
  process.exit(code);
});
