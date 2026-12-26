import type { AllUnits, Purse } from "@priemskiyyy/purse";
import type { Config } from "src/types/Config";

/**
 * Tells the command which purse is yours. Write it as `purse.config.ts` beside your package.json.
 *
 * @example
 * ```ts
 * export default config({ purse, close: () => sql.end() });
 * ```
 */
export function config<
  Type extends string,
  All extends AllUnits<Type>,
  Tx,
>(options: {
  purse: Purse<Type, All, Tx>;
  /** Closes your database when the command is done. */
  close?: () => unknown;
}): Config;

export function config(options: unknown): unknown {
  return options;
}
