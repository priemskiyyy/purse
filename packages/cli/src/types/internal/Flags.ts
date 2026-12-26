/** Everything that may stand behind two dashes and is about credits. */
export type Flags = {
  for?: string | undefined;
  until?: string | undefined;
  before?: string | undefined;
  limit?: string | undefined;
  times?: string | undefined;
  "at-once"?: string | undefined;
  customers?: string | undefined;
  yes?: boolean | undefined;
};
