import { monthly } from "@priemskiyyy/purse";
import type { Owner } from "@priemskiyyy/purse";
import { sql } from "src/sql";

/** What somebody gets by itself. Teams buy theirs. */
export const readPlan = async ({ type, id }: Owner<"team" | "user">) => {
  if (type === "team") {
    return null;
  }

  const [plan] = await sql`select from subscribers where id = ${id}`;

  if (plan === undefined) {
    return monthly(50);
  }

  return monthly(500);
};
