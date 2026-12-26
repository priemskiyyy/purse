import { hono } from "@priemskiyyy/purse-hono";
import { Hono } from "hono";
import type { Context } from "hono";
import { orderFilm } from "src/orderFilm";
import { purse } from "src/purse";
import { jobs } from "src/relay";
import { signIn } from "src/signIn";
import type { Env } from "src/signIn";
import { z } from "zod";

const { spend, refuse, routes } = hono({
  purse,
  owner: (context: Context<Env>) => ({
    type: "user",
    id: context.get("user"),
  }),
});

const body = z.object({ script: z.string() });

const paid = new Hono<Env>().route("/purse", routes).post(
  "/exports/:id",
  spend("exports", {
    cost: 1,
    for: ({ req }) => `export:${req.param("id")}`,
  }),
  (context) => context.json({ url: `/files/${context.req.param("id")}.pdf` }),
);

export const server = new Hono<Env>()
  .post("/webhooks/stripe", ({ req }) => jobs.webhooks.stripe(req.raw))
  .use(signIn)
  .route("/", paid)
  .post("/films/:id", async (context) => {
    const { script } = body.parse(await context.req.json());
    const id = context.req.param("id");
    const ordered = await orderFilm({ id, user: context.get("user"), script });

    if (ordered.status !== "held") {
      return refuse(context, "credits", ordered);
    }

    return context.json({ id }, 202);
  });
