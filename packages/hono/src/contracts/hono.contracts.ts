import { memory, monthly, Purse } from "@priemskiyyy/purse";
import { Hono } from "hono";
import type { Context } from "hono";
import { hc } from "hono/client";
import type { InferResponseType } from "hono/client";
import type { ExtractSchema } from "hono/types";
import type { HonoRoutes } from "src/types/HonoRoutes";
import type { NoWork } from "src/types/internal/NoWork";
import type { Written } from "src/types/internal/Written";
import type { Refusal } from "src/types/Refusal";
import { hono } from "src/utils/hono";
import { createRoutes } from "src/utils/internal/createRoutes";
import { expectTypeOf } from "vitest";

type Env = { Variables: { user: { id: string } } };

const purse = new Purse({
  owners: ["user", "team"],
  units: { credits: { allow: monthly(20) }, exports: {} },
  store: memory(),
});

/** A refusal is the answer of the core and its unit, and nobody learns two names for one reason. */
export const verifyRefusal = () => {
  expectTypeOf<Refusal>().branded.toEqualTypeOf<
    Written<NoWork & { unit: string }>
  >();
};

/** The routes are what the type says that they are. */
export const verifyRoutes = (
  ...given: Parameters<typeof createRoutes<"credits" | "exports", Env>>
) => {
  const routes = createRoutes<"credits" | "exports", Env>(...given);

  type Said = ExtractSchema<typeof routes>;
  type Promised = ExtractSchema<HonoRoutes<"credits" | "exports", Env>>;

  type Outputs<Schema> = {
    [Path in keyof Schema]: Schema[Path] extends {
      $get: { output: infer Output; status: infer Status };
    }
      ? [Status, Output]
      : never;
  };

  expectTypeOf<Outputs<Said>>().toEqualTypeOf<Outputs<Promised>>();
};

/** A price in front of a route, and what the compiler says about a mistake. */
export const verifyHono = () => {
  const { spend, refuse, routes } = hono({
    purse,
    owner: (context: Context<Env>) => ({
      type: "user",
      id: context.get("user").id,
    }),
  });

  const app = new Hono<Env>()
    .route("/purse", routes)
    .post(
      "/exports/:id",
      spend("exports", { cost: 1, for: ({ req }) => `export:${req.url}` }),
      (context) => context.json({ made: true }, 200),
    )
    .post(
      "/drafts",
      spend("credits", {
        cost: 1,
        for: ({ req }) => `draft:${req.url}`,
        cap: () => ({ name: "member:bob", units: 5, every: "day" }),
      }),
      (context) => context.json({ made: true }, 200),
    );

  const own = new Hono<Env>().post("/images", async (context) => {
    const { credits } = purse.for({ type: "user", id: "ada" });

    const image = await credits.spend(
      { for: "image:1", most: 5 },
      async () => ({
        used: 1,
        value: "a cat",
      }),
    );

    if (image.status !== "done") {
      return refuse(context, "credits", image);
    }

    // @ts-expect-error work that is done is no refusal
    refuse(context, "credits", image);

    // @ts-expect-error there is no such unit here either
    refuse(context, "films", { status: "short", left: 1, missing: 1 });

    return context.json({ url: image.value }, 200);
  });

  const { images } = hc<typeof own>("http://localhost");

  // The same as with `spend`: exactly the reasons that this work can hear.
  type Own = (typeof images)["$post"];

  expectTypeOf<
    InferResponseType<Own, 402>["status"]
  >().toEqualTypeOf<"short">();

  expectTypeOf<InferResponseType<Own, 409>["status"]>().toEqualTypeOf<
    "running" | "already"
  >();

  const client = hc<typeof app>("http://localhost");

  type Exports = (typeof client.exports)[":id"]["$post"];
  type Drafts = typeof client.drafts.$post;

  // Nobody can reach a cap that is not there.
  expectTypeOf<
    InferResponseType<Exports, 402>["status"]
  >().toEqualTypeOf<"short">();

  expectTypeOf<InferResponseType<Exports, 409>["status"]>().toEqualTypeOf<
    "running" | "already"
  >();

  // A member of a team may reach the cap.
  expectTypeOf<InferResponseType<Drafts, 402>["status"]>().toEqualTypeOf<
    "short" | "over"
  >();

  type States = InferResponseType<typeof client.purse.$get>;

  expectTypeOf<keyof States>().toEqualTypeOf<"credits" | "exports">();
  expectTypeOf<States["exports"]["left"]>().toEqualTypeOf<
    number | "unlimited"
  >();
  expectTypeOf<
    States["exports"]["holds"][number]["until"]
  >().toEqualTypeOf<number>();

  // @ts-expect-error there is no such unit
  spend("films", { cost: 1, for: () => "film:1" });

  // @ts-expect-error without a name, a request that is sent again is paid again
  spend("credits", { cost: 1 });

  // @ts-expect-error a kind has to stand before the colon
  spend("credits", { cost: 1, for: () => "film" });

  // @ts-expect-error a route has to know its price before it runs
  spend("credits", { for: () => "film:1", most: 5 });

  spend("credits", {
    cost: 1,
    for: () => "film:1",
    // @ts-expect-error that is no option
    witin: "5m",
  });

  // @ts-expect-error there are no companies here
  hono({ purse, owner: () => ({ type: "company", id: "1" }) });
};
