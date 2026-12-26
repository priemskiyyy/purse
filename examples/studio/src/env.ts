import { z } from "zod";

const secrets = z.string().transform((list) => list.split(","));

/** What the studio needs from its environment. */
export const env = z
  .object({ STUDIO_STRIPE_SECRETS: secrets })
  .parse(process.env);
