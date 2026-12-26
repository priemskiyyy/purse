import type { Store } from "@priemskiyyy/purse";
import type { Driver } from "src/types/Driver";
import type { SqlClient } from "src/types/SqlClient";
import { createStore } from "src/utils/internal/createStore";
import { keepAnswer } from "src/utils/internal/keepAnswer";
import { READ_COMMITTED } from "src/utils/internal/readCommitted";

type SqlAsk = Pick<SqlClient<never>, "unsafe">;

/**
 * Keeps the books in your PostgreSQL. `sql` is the client of postgres.js or of Bun. `/pg`, `/kysely`, `/drizzle` and `/pglite` have a function of their own, and `driver` is for any other client.
 *
 * @example
 * ```ts
 * import postgresjs from "postgres";
 *
 * const store = postgres({ sql: postgresjs(process.env.DATABASE_URL) });
 * ```
 */
export function postgres<Transaction>(options: {
  driver: Driver<Transaction>;
}): Store<Transaction>;

// The last one is the one that TypeScript talks about when a client fits neither.
export function postgres<Transaction extends SqlAsk>(options: {
  sql: SqlClient<Transaction>;
}): Store<Transaction>;

// A transaction of a `driver` can be anything, and one of `sql` needs `unsafe`. The overloads say so.
export function postgres<Transaction extends SqlAsk>(
  options: { sql: SqlClient<Transaction> } | { driver: Driver<Transaction> },
): Store<Transaction> {
  if ("driver" in options) {
    return createStore(options.driver);
  }

  const { sql } = options;

  return createStore({
    query: async (text, values, transaction) => {
      const rows = await (transaction ?? sql).unsafe(text, values);

      return Array.from(rows, (row) => ({ ...row }));
    },
    transaction: (run) =>
      keepAnswer(
        (work) => sql.begin(`isolation level ${READ_COMMITTED}`, work),
        run,
      ),
  });
}
