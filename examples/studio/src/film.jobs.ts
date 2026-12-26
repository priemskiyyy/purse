import { job } from "@priemskiyyy/relay";
import { z } from "zod";

export const film = job({
  input: z.object({ id: z.string(), user: z.string(), script: z.string() }),
  unique: { by: ({ id }) => id, until: "forever" },
  timeout: "10m",
});
