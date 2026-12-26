import type { PurseErrorCode } from "src/types/PurseErrorCode";

/**
 * Thrown for misuse, with a `code` to branch on. Too few credits are no misuse: that is an answer with a `status`.
 *
 * @example
 * ```ts
 * if (error instanceof PurseError && error.code === "INVALID_INPUT") {
 *   return badRequest(error.message);
 * }
 * ```
 */
export class PurseError extends Error {
  override name = "PurseError";
  code;

  constructor({
    code,
    message,
    ...options
  }: ErrorOptions & { code: PurseErrorCode; message: string }) {
    super(message, options);

    this.code = code;
  }
}
