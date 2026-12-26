import type { AnyPurse } from "src/types/internal/AnyPurse";

/**
 * What a `purse.config.ts` exports. Make it with `config()`.
 *
 * @example
 * ```ts
 * const mine: Config = config({ purse, close: () => sql.end() });
 * ```
 */
export type Config = {
  purse: AnyPurse;
  /** Closes your database when the command is done. */
  close?: (() => unknown) | undefined;
};
