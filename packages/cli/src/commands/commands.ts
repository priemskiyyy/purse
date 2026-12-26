import { check } from "src/commands/check";
import { give } from "src/commands/give";
import { log } from "src/commands/log";
import { refund } from "src/commands/refund";
import { show } from "src/commands/show";
import { stress } from "src/commands/stress";
import { take } from "src/commands/take";
import { tidy } from "src/commands/tidy";
import type { Command } from "src/types/internal/Command";

/** In the order of the help: first what only reads, then what changes something. */
export const COMMANDS = new Map<string, Command>(
  Object.entries({ show, log, check, give, take, refund, tidy, stress }),
);
