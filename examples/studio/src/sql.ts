import postgres from "postgres";

/** Connects with the first question, and not before. */
export const sql = postgres(
  process.env.STUDIO_DATABASE_URL ?? "postgres://localhost/studio",
  { onnotice: () => {} },
);
