import type { Config } from "src/types/Config";
import { CommandError } from "src/utils/internal/CommandError";
import { isObject } from "src/utils/internal/isObject";

const isConfig = (value: unknown): value is Config =>
  isObject(value) &&
  isObject(value.purse) &&
  "for" in value.purse &&
  "check" in value.purse;

/** What a `purse.config` exports. */
export const readConfig = (module: unknown) => {
  if (isObject(module) && isConfig(module.default)) {
    return module.default;
  }

  throw new CommandError(
    "the config exports no purse. Write: export default config({ purse });",
  );
};
