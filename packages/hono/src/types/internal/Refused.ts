import type { TypedResponse } from "hono";
import type { RefusalStatus } from "src/types/internal/RefusalStatus";

/** One kind of answer for each reason, so that the client of Hono knows which body comes with which status. */
export type Refused<One extends { status: keyof RefusalStatus }> =
  One extends unknown
    ? Response & TypedResponse<One, RefusalStatus[One["status"]], "json">
    : never;
