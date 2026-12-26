import { postgres } from "@priemskiyyy/purse-postgres";
import postgresjs from "postgres";
import { FROZEN_CLOCK } from "src/postgres/frozenClock.fixture";
import { Twin } from "src/postgres/Twin.fixture";
import { createDatabase } from "src/testing/createDatabase.fixture";
import { expect, test } from "vitest";

const LIVES = 80;
const STEPS = 60;

/** The rules are the same code in both. What differs is everything around them: what the SQL reads, writes, counts and sorts. */
test(
  `memory and PostgreSQL say the same in ${LIVES} random lives, after every step`,
  { timeout: 180_000 },
  async () => {
    const sql = postgresjs(await createDatabase("twins"), {
      max: 1,
      onnotice: () => {},
    });

    await sql.unsafe(FROZEN_CLOCK);

    for (let seed = 1; seed <= LIVES; seed += 1) {
      const told: string[] = [];

      for await (const { name, answers } of new Twin({ sql, seed }).live(
        STEPS,
      )) {
        const [inMemory, inPostgres] = answers;

        told.push(name);
        expect(inPostgres, `life ${seed}: ${told.join(", ")}`).toEqual(
          inMemory,
        );
      }

      // Tidying is for everybody, so the next life begins alone.
      expect(await postgres({ sql }).audit()).toEqual([]);
      await sql`truncate purse_accounts cascade`;
    }

    await sql.end();
  },
);
