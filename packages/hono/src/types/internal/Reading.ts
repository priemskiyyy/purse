import type { Written } from "src/types/internal/Written";
import type { RouteError } from "src/types/RouteError";

type Answer<Input, Output, Status extends number> = {
  input: Input;
  output: Output;
  outputFormat: "json";
  status: Status;
};

/** One unit, asked for by its name: what is there, or whose mistake it was. */
export type Reading<Value, Query> = {
  [Status in 200 | 400 | 404]: Answer<
    { param: { unit: string }; query?: Query },
    {
      200: Written<Value>;
      400: Extract<RouteError, { code: "INVALID_INPUT" }>;
      404: Extract<RouteError, { code: "UNKNOWN_UNIT" }>;
    }[Status],
    Status
  >;
}[200 | 400 | 404];
