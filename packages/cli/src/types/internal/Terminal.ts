/** Everything that a command has to do with the world outside. */
export type Terminal = {
  /** A line that was asked for. */
  say: (line: string) => void;
  /** A line about what went wrong. */
  complain: (line: string) => void;
  /** Imports the config of the app: this file, or the `purse.config` of the folder. `env` is a file with what the app reads from its environment. */
  load: (files: {
    config: string | undefined;
    env: string | undefined;
  }) => Promise<unknown>;
};
