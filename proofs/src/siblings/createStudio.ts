import { dock } from "@priemskiyyy/dock";
import { stripe } from "@priemskiyyy/dock/stripe";
import { Purse } from "@priemskiyyy/purse";
import { pg as keepBooks } from "@priemskiyyy/purse-postgres/pg";
import { job, Relay } from "@priemskiyyy/relay";
import { pg as keepJobs } from "@priemskiyyy/relay-postgres/pg";
import type { Pool, PoolClient } from "pg";
import type { FilmPoint } from "src/siblings/FilmPoint";
import { z } from "zod";

export const SECRET = "whsec_a-test";

/** A small app with all three libraries in one database, and with one pool. */
export const createStudio = (
  pool: Pool,
  {
    reach,
  }: { reach: (point: FilmPoint, attempt: number) => Promise<void> | void },
) => {
  const purse = new Purse({
    owners: ["user"],
    units: { credits: {} },
    store: keepBooks({ pool }),
  });

  const relay = new Relay({
    store: keepJobs({ pool }),
    jobs: {
      film: job({
        input: z.object({ id: z.string() }),
        timeout: "500ms",
        retry: { times: 5, first: "10ms", longest: "50ms" },
      }),
      webhooks: dock({
        stripe: stripe({
          secrets: [SECRET],
          events: {
            "payment_intent.succeeded": z.object({
              id: z.string(),
              credits: z.number(),
            }),
          },
        }),
      }),
    },
  });

  const { credits } = purse.for({ type: "user", id: "ada" });

  const save = (client: Pool | PoolClient, text: string) =>
    client.query("insert into written (text) values ($1)", [text]);

  const worker = relay.worker(
    {
      film: async ({ id }, { job: { attempt }, finish, fail }) => {
        await reach("before the hold", attempt);

        const { status } = await credits.hold({
          for: `film:${id}`,
          most: 10,
          within: "10m",
        });

        if (status !== "held") {
          return fail(`the credits said ${status}`);
        }

        await reach("after the hold", attempt);
        await save(pool, "rendered");
        await reach("after the work", attempt);

        await finish(async (tx) => {
          await save(tx, "saved");
          await reach("before the charge", attempt);
          await credits.charge({ for: `film:${id}`, used: 4, tx });
          await reach("after the charge", attempt);
        });

        await reach("after finish", attempt);
      },
      webhooks: {
        stripe: {
          missed: null,
          "payment_intent.succeeded": async (
            { id, credits: units },
            { finish },
          ) => {
            await finish((tx) =>
              credits.give(units, { for: `purchase:${id}`, until: null, tx }),
            );
          },
        },
      },
    },
    { onError: () => {} },
  );

  return { purse, credits, relay, worker };
};
