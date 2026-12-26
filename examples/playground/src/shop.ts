import type { Name } from "@priemskiyyy/purse";
import { Hono } from "hono";
import { purse } from "src/purse";
import { match } from "ts-pattern";
import { z } from "zod";

const event = z.object({
  kind: z.enum(["paid", "paid back"]),
  payment: z.string(),
  owner: z.object({ type: z.enum(["user", "team"]), id: z.string() }),
});

/** What a shop tells, as often as it wants, and in any order. */
export const shop = new Hono().post("/", async (context) => {
  const { kind, payment, owner } = event.parse(await context.req.json());
  const { credits } = purse.for(owner);
  const name: Name = `purchase:${payment}`;

  const told = await match(kind)
    .with("paid", () => credits.give(100, { for: name, until: null }))
    .with("paid back", () => credits.take({ for: name }))
    .exhaustive();

  // The purchase was not told yet. With an error, a shop comes again.
  if (told.status === "unknown") {
    return context.json(told, 503);
  }

  return context.json(told);
});
