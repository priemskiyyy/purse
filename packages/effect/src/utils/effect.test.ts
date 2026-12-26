import type { Cap, Owner, State } from "@priemskiyyy/purse";
import { monthly, Purse } from "@priemskiyyy/purse";
import { attack, createTestPurse } from "@priemskiyyy/purse/testing";
import { Context, Deferred, Effect, Exit, Fiber, Stream } from "effect";
import { NotEnough } from "src/errors/NotEnough";
import { effect } from "src/utils/effect";
import { describe, expect, it } from "vitest";

class CurrentUser extends Context.Service<CurrentUser, { id: string }>()(
  "CurrentUser",
) {}

const cap: Cap = { name: "feature:film", units: 4, every: "month" };

const owner: Owner<"user"> = { type: "user", id: "ada" };

const start = () => {
  const { purse, customer } = createTestPurse({
    options: { owners: ["user"], units: { credits: { allow: monthly(5) } } },
  });

  const { credits } = effect({
    purse,
    owner: Effect.map(CurrentUser, ({ id }) => ({ type: "user", id })),
  });

  const provide = <Value, Error>(
    program: Effect.Effect<Value, Error, CurrentUser>,
  ) => Effect.provideService(program, CurrentUser, { id: "ada" });

  return {
    purse,
    credits,
    ada: customer("ada").credits,
    run: <Value>(program: Effect.Effect<Value, never, CurrentUser>) =>
      Effect.runPromise(provide(program)),
    runExit: <Value, Error>(
      program: Effect.Effect<Value, Error, CurrentUser>,
    ) => Effect.runPromiseExit(provide(program)),
  };
};

const untouched = { left: 5, held: 0 };

describe("spend", () => {
  it("runs work that is paid, and says what is left", async () => {
    const { credits, run, ada } = start();

    const written = credits.spend(
      { for: "draft:1", most: 4 },
      Effect.succeed({ used: 3, value: "text" }),
    );

    const drawn = credits.spend(
      { for: "image:1", cost: 2 },
      Effect.succeed("picture"),
    );

    expect(await run(Effect.orDie(written))).toMatchObject({
      value: "text",
      used: 3,
      left: 2,
      lost: 0,
    });
    expect(await run(Effect.orDie(drawn))).toMatchObject({
      value: "picture",
      used: 2,
      left: 0,
    });
    expect((await ada.log()).map(({ kind }) => kind)).toEqual([
      "charge",
      "hold",
      "charge",
      "hold",
      "give",
    ]);
  });

  it("has a tag for each reason why work did not run", async () => {
    const { credits, run } = start();

    const say = (name: string, work = Effect.succeed("made")) =>
      credits.spend({ for: `film:${name}`, cost: 2, cap }, work).pipe(
        Effect.map(({ value }) => value),
        Effect.catchTags({
          NotEnough: ({ unit, left, missing }) =>
            Effect.succeed(`${left} ${unit} left, ${missing} missing`),
          CapReached: ({ left }) => Effect.succeed(`${left} of the cap`),
          AlreadyRunning: ({ until }) => Effect.succeed(until.toISOString()),
          AlreadyDone: ({ used }) => Effect.succeed(`paid ${used}`),
        }),
      );

    // The work is the same work again, so this is a double click.
    const twice = credits
      .spend({ for: "film:1", cost: 1 }, say("1"))
      .pipe(Effect.orDie);

    expect(await run(twice)).toMatchObject({
      value: "2027-01-10T12:10:00.000Z",
    });
    expect(await run(say("1"))).toBe("paid 1");
    expect(await run(say("2"))).toBe("made");
    expect(await run(say("3"))).toBe("made");
    expect(await run(say("4"))).toBe("0 of the cap");
  });

  it("says how much is missing", async () => {
    const { credits, runExit, ada } = start();

    const exit = await runExit(
      credits.spend({ for: "film:1", cost: 7 }, Effect.succeed("made")),
    );

    expect(exit).toEqual(
      Exit.fail(new NotEnough({ unit: "credits", left: 5, missing: 2 })),
    );
    expect(await ada.state()).toMatchObject(untouched);
  });

  it("costs nothing when the work fails, and it may be tried again", async () => {
    const { credits, run, ada } = start();

    const say = (work: Effect.Effect<string, "refused">) =>
      credits.spend({ for: "draft:1", cost: 3 }, work).pipe(
        Effect.map(({ value }) => value),
        Effect.catch((error) => Effect.succeed(error)),
      );

    expect(await run(say(Effect.fail("refused")))).toBe("refused");
    expect(await ada.state()).toMatchObject(untouched);
    expect(await run(say(Effect.succeed("text")))).toBe("text");
    expect(await ada.left()).toBe(2);
  });

  it("costs nothing when the work dies", async () => {
    const { credits, runExit, ada } = start();

    const exit = await runExit(
      credits.spend({ for: "draft:1", cost: 3 }, Effect.die(new Error("boom"))),
    );

    expect(Exit.hasDies(exit)).toBe(true);
    expect(await ada.state()).toMatchObject(untouched);
  });

  it("costs nothing when the work is interrupted", async () => {
    const { credits, runExit, ada } = start();

    const exit = await runExit(
      Effect.gen(function* () {
        const started = yield* Deferred.make<boolean>();

        const fiber = yield* Effect.forkChild(
          credits.spend(
            { for: "draft:1", cost: 3 },
            Effect.andThen(Deferred.succeed(started, true), Effect.never),
          ),
        );

        yield* Deferred.await(started);
        yield* Fiber.interrupt(fiber);
      }),
    );

    expect(Exit.isSuccess(exit)).toBe(true);
    expect(await ada.state()).toMatchObject(untouched);
  });

  /** The books are slow, so an interruption arrives while they are open. */
  const interruptWhen = async (isMoment: (state: State) => boolean) => {
    const { purse, ada } = start();
    const { store } = purse.options;
    const moment = Promise.withResolvers<boolean>();

    const { credits } = effect({
      purse: new Purse({
        ...purse.options,
        store: {
          ...store,
          change: async (place, need, run, tx) => {
            const answer = await store.change(place, need, run, tx);

            if (isMoment(await ada.state())) {
              moment.resolve(true);
              await new Promise((resolve) => {
                setTimeout(resolve, 20);
              });
            }

            return answer;
          },
        },
      }),
      owner: Effect.succeed(owner),
    });

    let runs = 0;

    const work = Effect.sync(() => {
      runs += 1;

      return "text";
    });

    await Effect.runPromise(
      Effect.gen(function* () {
        const fiber = yield* Effect.forkChild(
          credits.spend({ for: "draft:1", cost: 3 }, work),
        );

        yield* Effect.promise(() => moment.promise);
        yield* Fiber.interrupt(fiber);
      }),
    );

    const { left, held } = await ada.state();

    return { left, held, runs };
  };

  it("leaves nothing held when somebody interrupts it before the work", async () => {
    expect(await interruptWhen(({ held }) => held === 3)).toEqual({
      ...untouched,
      runs: 0,
    });
  });

  it("is paid when somebody interrupts it after the work", async () => {
    expect(
      await interruptWhen(({ left, held }) => left === 2 && held === 0),
    ).toEqual({ left: 2, held: 0, runs: 1 });
  });

  it("takes a database that fails for a defect, and for no reason", async () => {
    const { purse } = start();

    const { credits } = effect({
      purse: new Purse({
        ...purse.options,
        store: {
          ...purse.options.store,
          change: async () => {
            throw new Error("The database is down.");
          },
        },
      }),
      owner: Effect.succeed(owner),
    });

    const exit = await Effect.runPromiseExit(
      credits.spend({ for: "draft:1", cost: 1 }, Effect.succeed("text")),
    );

    expect(Exit.hasDies(exit)).toBe(true);
    expect(Exit.hasFails(exit)).toBe(false);
  });

  it("holds against everything that attack does", async () => {
    const findings = await attack(async ({ credits: mine, request, work }) => {
      const { credits } = effect({
        purse: {
          for: () => ({ credits: mine }),
          options: { units: { credits: {} } },
        },
        owner: Effect.succeed({ type: "user", id: "ada" }),
      });

      await Effect.runPromise(
        credits.spend(
          { for: `draft:${request}`, cost: 5 },
          Effect.promise(work),
        ),
      );
    });

    expect(findings).toEqual([]);
  });
});

describe("stream", () => {
  const write = (cost: { add: (units: number) => void }) =>
    Stream.fromIterable(["one", "two", "three"], { chunkSize: 1 }).pipe(
      Stream.tap(() => Effect.sync(() => cost.add(1))),
    );

  it("is paid at the end", async () => {
    const { credits, run, ada } = start();

    const words = credits.stream({ for: "draft:1", most: 4 }, write);

    expect(await run(Effect.orDie(Stream.runCollect(words)))).toEqual([
      "one",
      "two",
      "three",
    ]);
    expect(await ada.state()).toMatchObject({ left: 2, held: 0 });
  });

  it("costs what was made when nobody wants the rest", async () => {
    const { credits, run, ada } = start();

    const words = credits
      .stream({ for: "draft:1", most: 4 }, write)
      .pipe(Stream.take(1));

    await run(Effect.orDie(Stream.runDrain(words)));

    expect(await ada.state()).toMatchObject({ left: 4, held: 0 });
  });

  it("costs what was made when it breaks, and nothing before that", async () => {
    const { credits, runExit, ada } = start();
    const broken = Stream.fail("broken");

    const nothing = credits.stream({ for: "draft:1", most: 4 }, () => broken);

    await runExit(Stream.runDrain(nothing));

    expect(await ada.state()).toMatchObject(untouched);

    const some = credits.stream({ for: "draft:1", most: 4 }, (cost) =>
      Stream.concat(write(cost), broken),
    );

    expect(Exit.isFailure(await runExit(Stream.runDrain(some)))).toBe(true);
    expect(await ada.state()).toMatchObject({ left: 2, held: 0 });
  });

  it("has the same reasons not to start", async () => {
    const { credits, run, ada } = start();

    const say = credits.stream({ for: "draft:1", most: 9 }, write).pipe(
      Stream.runCollect,
      Effect.map((words) => words.join()),
      Effect.catchTag("NotEnough", ({ missing }) =>
        Effect.succeed(`${missing} missing`),
      ),
      Effect.orDie,
    );

    expect(await run(say)).toBe("4 missing");
    expect(await ada.state()).toMatchObject(untouched);
  });

  it.each([0.5, -1, Number.NaN])(
    "cannot have a part that cost %s, and costs what was made before",
    async (units) => {
      const { credits, runExit, ada } = start();

      const odd = credits.stream({ for: "draft:1", most: 4 }, (cost) =>
        Stream.sync(() => {
          cost.add(2);
          cost.add(units);
        }),
      );

      expect(Exit.hasDies(await runExit(Stream.runDrain(odd)))).toBe(true);
      expect(await ada.state()).toMatchObject({ left: 3, held: 0 });
    },
  );

  it("may have parts that cost nothing", async () => {
    const { credits, run, ada } = start();

    const words = credits.stream({ for: "draft:1", most: 4 }, (cost) =>
      Stream.sync(() => cost.add(0)),
    );

    await run(Effect.orDie(Stream.runDrain(words)));

    expect(await ada.state()).toMatchObject(untouched);
  });
});

describe("ask", () => {
  it("does everything else that a balance can do", async () => {
    const { credits, run } = start();

    expect(await run(credits.ask((mine) => mine.left()))).toBe(5);
    expect(await run(credits.ask((mine) => mine.used({ last: "1d" })))).toEqual(
      [],
    );
  });
});
