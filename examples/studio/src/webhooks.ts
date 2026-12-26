import { dock } from "@priemskiyyy/dock";
import { stripe } from "@priemskiyyy/dock/stripe";
import { env } from "src/env";
import { z } from "zod";

// The server that opens the checkout writes both into the metadata.
const user = z.string();
const credits = z.coerce.number().int().positive();

export const webhooks = dock({
  stripe: stripe({
    secrets: env.STUDIO_STRIPE_SECRETS,
    events: {
      "payment_intent.succeeded": z.object({
        id: z.string(),
        metadata: z.object({ user, credits }),
      }),
      "charge.refunded": z.object({
        payment_intent: z.string(),
        // Not when only a part of the money went back.
        refunded: z.boolean(),
        metadata: z.object({ user }),
      }),
    },
  }),
});
