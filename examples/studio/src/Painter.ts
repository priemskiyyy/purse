import { Context } from "effect";
import type { Effect } from "effect";

export class Painter extends Context.Service<
  Painter,
  {
    paint: (
      prompt: string,
    ) => Effect.Effect<{ used: number; value: string }, "refused">;
  }
>()("Painter") {}
