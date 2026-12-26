import { attack, createTestPurse } from "@priemskiyyy/purse/testing";
import { Effect } from "effect";
import { CurrentUser } from "src/CurrentUser";
import { Painter } from "src/Painter";
import { createPaintPicture } from "src/paintPicture";
import { units } from "src/units";
import { expect, test } from "vitest";

const start = () => {
  const books = createTestPurse({ options: { owners: ["user"], units } });
  const paintPicture = createPaintPicture(books.purse);

  const run = (id: string, prompt: string) =>
    paintPicture(id, prompt).pipe(
      Effect.catchTag("NotEnough", ({ missing }) =>
        Effect.succeed(`${missing} missing`),
      ),
      Effect.catchTag("AlreadyDone", () => Effect.succeed("painted before")),
      Effect.catchTag("AlreadyRunning", () => Effect.succeed("one moment")),
      Effect.catch((reason) => Effect.succeed(reason)),
      Effect.provideService(CurrentUser, { id: "ada" }),
      Effect.provideService(Painter, {
        paint: (what) => {
          if (what === "") {
            return Effect.fail("refused");
          }

          return Effect.succeed({ used: 15, value: `a picture of ${what}` });
        },
      }),
      Effect.runPromise,
    );

  return { ...books.customer("ada"), run };
};

test("a picture costs what the painter says, and one that was refused nothing", async () => {
  const { credits, run } = start();

  expect(await run("1", "")).toBe("refused");
  expect(await credits.state()).toMatchObject({ left: 50, held: 0 });
  expect(await run("1", "a cat")).toBe("a picture of a cat");
  expect(await run("1", "a cat")).toBe("painted before");
  await run("2", "a dog");
  expect(await run("3", "a bird")).toBe("a picture of a bird");
  expect(await run("4", "a fish")).toBe("15 missing");
  expect(await credits.left()).toBe(5);
});

test("nobody pays twice for a picture, whatever happens", async () => {
  const findings = await attack(({ credits, request, work }) => {
    // The books of the attack, with the units that the service reads.
    const paintPicture = createPaintPicture({
      options: { units },
      for: () => ({ credits }),
    });

    return paintPicture(request, "a cat").pipe(
      Effect.provideService(CurrentUser, { id: "ada" }),
      Effect.provideService(Painter, {
        paint: () =>
          Effect.promise(async () => ({ used: await work(), value: "a cat" })),
      }),
      Effect.runPromise,
    );
  });

  expect(findings).toEqual([]);
});
