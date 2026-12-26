import type { Cap } from "src/types/Cap";

/** What a change is about, so that the store reads it too. */
export type Asked = {
  grants?: string[];
  holds?: string[];
  cap?: Cap | undefined;
};
