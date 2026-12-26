/** The command cannot do what was asked, and the message says why. */
export class CommandError extends Error {
  override name = "CommandError";
}
