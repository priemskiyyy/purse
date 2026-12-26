import { schema as jobs } from "@priemskiyyy/relay-postgres";
import { Pool } from "pg";
import { createStudio } from "src/siblings/createStudio";
import { createDatabase } from "src/testing/createDatabase.fixture";

/** A studio with a database of its own, seen from outside. */
export const openStudio = async (name: string) => {
  const url = await createDatabase(name);
  const pool = new Pool({ connectionString: url, max: 4 });

  await pool.query(jobs);
  await pool.query("create table written (text text not null)");

  const ask = async (question: string, values: string[]) => {
    const { rows } = await pool.query<{ count: number }>(question, values);

    return rows[0]?.count ?? 0;
  };

  return {
    ...createStudio(pool, { reach: () => {} }),
    url,
    /** How often a server wrote this. */
    count: (text: string) =>
      ask("select count(*)::int as count from written where text = $1", [text]),
    countDone: () =>
      ask("select count(*)::int as count from jobs where state = 'DONE'", []),
    close: () => pool.end(),
  };
};
