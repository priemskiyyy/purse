import { z } from "zod";

/** What `scripts/playground.mjs` says to each of its servers. */
export const env = z
  .object({
    DATABASE_URL: z.url(),
    CLIENT: z.enum(["postgres", "pg", "kysely", "drizzle"]).default("postgres"),
  })
  .parse(process.env);
