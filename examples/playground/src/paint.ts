import type { Name, Owner } from "@priemskiyyy/purse";
import { effect } from "@priemskiyyy/purse-effect";
import { Effect } from "effect";
import { purse } from "src/purse";
import { runModel } from "src/runModel";

type Painted =
  | { status: 200; body: { url: string } }
  | { status: 402; body: { missing: number } }
  | { status: 409; body: { code: "ALREADY_RUNNING" | "ALREADY_DONE" } };

const answer = (painted: Painted) => Effect.succeed(painted);

/** The same with Effect: whatever kept it from running is an error with a tag, and each of them gets an answer. */
export const paint = (user: string, id: string) => {
  const name: Name = `painting:${id}`;

  const { credits } = effect({
    purse,
    owner: Effect.succeed({ type: "user", id: user } satisfies Owner<"user">),
  });

  const work = Effect.tryPromise(async () => {
    await runModel({ owner: user, name }, { takes: 40, breaks: false });

    return { used: 12, value: `/files/${id}.png` };
  });

  return credits.spend({ for: name, most: 20, within: "5s" }, work).pipe(
    Effect.flatMap(({ value: url }) => answer({ status: 200, body: { url } })),
    Effect.catchTags({
      NotEnough: ({ missing }) => answer({ status: 402, body: { missing } }),
      AlreadyRunning: () =>
        answer({ status: 409, body: { code: "ALREADY_RUNNING" } }),
      AlreadyDone: () =>
        answer({ status: 409, body: { code: "ALREADY_DONE" } }),
    }),
  );
};
