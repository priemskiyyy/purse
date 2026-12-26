import type { Owner } from "@priemskiyyy/purse";
import { hono } from "@priemskiyyy/purse-hono";
import { Hono } from "hono";
import type { Context } from "hono";
import { streamText } from "hono/streaming";
import { openPurse } from "src/openPurse";
import { signIn } from "src/signIn";
import type { Env } from "src/signIn";
import { writeWords } from "src/writeWords";

const { spend, refuse, routes } = hono({
  purse: { for: (owner: Owner<"user">) => openPurse().for(owner) },
  owner: (context: Context<Env>) => ({ type: "user", id: context.get("user") }),
});

export const server = new Hono<Env>()
  .use(signIn)
  .route("/purse", routes)
  .post(
    "/exports/:id",
    spend("exports", {
      cost: 1,
      for: ({ req }) => `export:${req.param("id")}`,
    }),
    (context) => context.json({ url: `/files/${context.req.param("id")}.pdf` }),
  )
  .post("/chats/:id", async (context) => {
    const id = context.req.param("id");

    const { credits } = openPurse().for({
      type: "user",
      id: context.get("user"),
    });

    const chat = await credits.stream(
      { for: `chat:${id}`, most: 20 },
      writeWords,
    );

    if (chat.status !== "open") {
      return refuse(context, "credits", chat);
    }

    // Without this, whoever leaves early pays nothing.
    context.executionCtx.waitUntil(chat.done);

    return streamText(context, async (page) => {
      for await (const word of chat.value) {
        await page.write(word);

        if (page.aborted) {
          return;
        }
      }
    });
  });
