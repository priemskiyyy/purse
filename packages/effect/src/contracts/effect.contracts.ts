import type { Done, MemoryTransaction, Owner, Units } from "@priemskiyyy/purse";
import { memory, monthly, Purse } from "@priemskiyyy/purse";
import { Context, Effect, Stream } from "effect";
import type { AlreadyDone } from "src/errors/AlreadyDone";
import type { AlreadyRunning } from "src/errors/AlreadyRunning";
import type { CapReached } from "src/errors/CapReached";
import type { NotEnough } from "src/errors/NotEnough";
import { effect } from "src/utils/effect";
import { expectTypeOf } from "vitest";

class CurrentUser extends Context.Service<CurrentUser, { id: string }>()(
  "CurrentUser",
) {}

class Models extends Context.Service<
  Models,
  { write: Effect.Effect<{ used: number; value: string }, "refused"> }
>()("Models") {}

type SignedOut = { _tag: "SignedOut" };

const signedOut: SignedOut = { _tag: "SignedOut" };

const purse = new Purse({
  owners: ["user", "team"],
  units: { credits: { allow: monthly(20) }, exports: {} },
  store: memory(),
});

const owner = Effect.gen(function* () {
  const { id } = yield* CurrentUser;

  if (id === "") {
    return yield* Effect.fail(signedOut);
  }

  return { type: "user", id } satisfies Owner<"user">;
});

type Reason = NotEnough | AlreadyRunning | AlreadyDone;

/** What can go wrong and what is needed is known by type. */
export const verifyEffect = (tx: MemoryTransaction) => {
  const { credits, exports } = effect({ purse, owner });

  const draft = credits.spend(
    { for: "draft:1", most: 50 },
    Models.use(({ write }) => write),
  );

  // Whoever asks, and who writes, has to be there. Being signed out is one of the answers.
  expectTypeOf(draft).toEqualTypeOf<
    Effect.Effect<
      Done<string>,
      Reason | "refused" | SignedOut,
      CurrentUser | Models
    >
  >();

  const picture = exports.spend(
    {
      for: "image:1",
      cost: 2,
      cap: { name: "member:bob", units: 5, every: "day" },
    },
    Effect.succeed("picture"),
  );

  // Only with a cap can somebody reach it.
  expectTypeOf(picture).toEqualTypeOf<
    Effect.Effect<Done<string>, Reason | CapReached | SignedOut, CurrentUser>
  >();

  const words = credits.stream({ for: "draft:1", most: 50 }, (cost) =>
    Stream.fromIterable(["one", "two"]).pipe(
      Stream.tap(() => Effect.sync(() => cost.add(1))),
    ),
  );

  expectTypeOf(words).toEqualTypeOf<
    Stream.Stream<string, Reason | SignedOut, CurrentUser>
  >();

  expectTypeOf(credits.ask((mine) => mine.left())).toEqualTypeOf<
    Effect.Effect<Units, SignedOut, CurrentUser>
  >();

  return credits.ask((mine) => mine.take({ for: "purchase:1", tx }));
};

/** What the compiler says about a mistake. */
export const listMistakes = () => {
  const { credits } = effect({ purse, owner });
  const draft = credits.spend({ for: "draft:1", cost: 1 }, Effect.void);

  return [
    // @ts-expect-error nobody can reach a cap that is not there
    Effect.catchTag(draft, "CapReached", () => Effect.void),

    // @ts-expect-error work with `most` has to say what it used
    credits.spend({ for: "draft:1", most: 50 }, Effect.succeed("text")),

    // @ts-expect-error without a name, work that is tried again is paid again
    credits.spend({ cost: 1 }, Effect.succeed("text")),

    // @ts-expect-error a stream has to say the most it may cost
    credits.stream({ for: "draft:1", cost: 1 }, () => Stream.empty),

    // @ts-expect-error that is no option
    credits.spend({ for: "draft:1", cost: 1, witin: "5m" }, Effect.void),

    effect({
      purse,
      // @ts-expect-error there are no companies here
      owner: Effect.map(CurrentUser, ({ id }) => ({ type: "company", id })),
    }),
  ];
};
