import type { Kysely, Transaction } from "kysely";
import { CompiledQuery } from "kysely";
import { createStore } from "src/utils/internal/createStore";
import { READ_COMMITTED } from "src/utils/internal/readCommitted";

/**
 * Keeps the books in PostgreSQL, with your Kysely. A transaction is the one of `db.transaction().execute`.
 *
 * @example
 * ```ts
 * const store = kysely({ db: new Kysely<Database>({ dialect }) });
 * ```
 */
export const kysely = <Database>({ db }: { db: Kysely<Database> }) =>
  createStore<Transaction<Database>>({
    query: async (text, values, transaction) => {
      // A plugin of the app may give the columns other names, or read a text as JSON.
      const { rows } = await (transaction ?? db)
        .withoutPlugins()
        .executeQuery<object>(CompiledQuery.raw(text, values));

      return rows.map((row) => ({ ...row }));
    },
    transaction: (run) =>
      db.transaction().setIsolationLevel(READ_COMMITTED).execute(run),
  });
