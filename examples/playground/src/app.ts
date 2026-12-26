import { readFile } from "node:fs/promises";
import { hono } from "@priemskiyyy/purse-hono";
import { Effect } from "effect";
import { Hono } from "hono";
import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import { streamText } from "hono/streaming";
import { openChat } from "src/openChat";
import { paint } from "src/paint";
import { purse } from "src/purse";
import { runModel } from "src/runModel";
import { shop } from "src/shop";
import { signIn } from "src/signIn";
import type { Env } from "src/signIn";
import { sql } from "src/sql";
import { writeStory } from "src/writeStory";

const page = await readFile(new URL("../page.html", import.meta.url), "utf8");

const { spend, refuse, routes } = hono({
  purse,
  owner: (context: Context<Env>) => ({ type: "user", id: context.get("user") }),
});

const team = hono({
  purse,
  owner: (context: Context<Env>) => ({
    type: "team",
    id: context.req.param("team") ?? "",
  }),
});

const account = new Hono<Env>()
  .route("/purse", routes)
  .put("/pro", async (context) => {
    await sql`
      insert into subscribers (id) values (${context.get("user")})
      on conflict do nothing`;

    return context.json({});
  })
  .delete("/", async (context) => {
    await purse.forget({ type: "user", id: context.get("user") });

    return context.json({});
  });

const work = new Hono<Env>()
  // A price that is known before.
  .post(
    "/pictures/:id",
    spend("credits", {
      cost: 5,
      for: ({ req }) => `picture:${req.param("id")}`,
      within: "5s",
    }),
    async (context) => {
      const { takes = "40", breaks } = context.req.query();
      const id = context.req.param("id");

      await runModel(
        { owner: context.get("user"), name: `picture:${id}` },
        { takes: Number.parseInt(takes, 10), breaks: breaks !== undefined },
      );

      return context.json({ url: `/files/${id}.png` });
    },
  )
  // A unit of its own, three a day.
  .post(
    "/exports/:id",
    spend("exports", {
      cost: 1,
      for: ({ req }) => `export:${req.param("id")}`,
    }),
    (context) => context.json({ url: `/files/${context.req.param("id")}.pdf` }),
  )
  // The team pays, and one member may take so much of it a day.
  .post(
    "/teams/:team/drawings/:id",
    team.spend("credits", {
      cost: 6,
      for: ({ req }) => `drawing:${req.param("id")}`,
      cap: (context) => ({
        name: `member:${context.get("user")}`,
        units: 20,
        every: "day",
      }),
    }),
    (context) => context.json({ url: `/files/${context.req.param("id")}.svg` }),
  )
  .post("/stories/:id", async (context) => {
    const user = context.get("user");
    const id = context.req.param("id");
    const { credits } = purse.for({ type: "user", id: user });

    const story = await writeStory(
      {
        credits,
        write: async () => {
          await runModel(
            { owner: user, name: `story:${id}` },
            { takes: 40, breaks: false },
          );

          return { text: `Once upon a time, ${user} had a purse.`, used: 7 };
        },
        save: (text) => sql`
          insert into stories (id, owner, text) values (${id}, ${user}, ${text})
          on conflict (id) do update set text = excluded.text`,
      },
      id,
    );

    if (story.status !== "done") {
      return refuse(context, "credits", story);
    }

    return context.json({ text: story.value, warning: story.warning });
  })
  .get("/stories/:id", async (context) => {
    const [story] = await sql<{ text: string }[]>`
      select text from stories
      where id = ${context.req.param("id")} and owner = ${context.get("user")}`;

    if (story === undefined) {
      return context.json({ code: "NOT_WRITTEN" }, 404);
    }

    return context.json(story);
  })
  .post("/stories/:id/refund", async (context) => {
    const { credits } = purse.for({ type: "user", id: context.get("user") });

    return context.json(
      await credits.refund({ for: `story:${context.req.param("id")}` }),
    );
  })
  .post("/chats/:id", async (context) => {
    const { credits } = purse.for({ type: "user", id: context.get("user") });
    const chat = await openChat(credits, context.req.param("id"));

    if (chat.status !== "open") {
      return refuse(context, "credits", chat);
    }

    return streamText(context, async (out) => {
      for await (const word of chat.value) {
        await out.write(word);

        if (out.aborted) {
          return;
        }
      }
    });
  })
  .post("/paintings/:id", async (context) => {
    const { status, body } = await Effect.runPromise(
      paint(context.get("user"), context.req.param("id")),
    );

    return context.json(body, status);
  });

export const app = new Hono<Env>()
  .onError((error, context) => {
    if (error instanceof HTTPException) {
      return error.getResponse();
    }

    return context.json({ code: "BROKEN", message: error.message }, 500);
  })
  .get("/", (context) => context.html(page))
  .route("/shop", shop)
  .use(signIn)
  .route("/me", account)
  .route("/", work);
