import type { DrizzleDatabase } from "src/types/DrizzleDatabase";
import { createStore } from "src/utils/internal/createStore";
import { keepAnswer } from "src/utils/internal/keepAnswer";
import { READ_COMMITTED } from "src/utils/internal/readCommitted";
import { toDrizzle } from "src/utils/internal/toDrizzle";

type DrizzleAsk = Pick<DrizzleDatabase<never>, "execute">;

/**
 * Keeps the books in PostgreSQL, with your Drizzle. A transaction is the one of `db.transaction`.
 *
 * @example
 * ```ts
 * const store = drizzle({ db: drizzleOrm({ client: pool }) });
 * ```
 */
export const drizzle = <Transaction extends DrizzleAsk>({
  db,
}: {
  db: DrizzleDatabase<Transaction>;
}) =>
  createStore<Transaction>({
    query: async (text, values, transaction) => {
      const answer = await (transaction ?? db).execute(toDrizzle(text, values));
      const rows = Array.isArray(answer) ? answer : answer.rows;

      return rows.map((row) => ({ ...row }));
    },
    transaction: (run) =>
      keepAnswer(
        (work) => db.transaction(work, { isolationLevel: READ_COMMITTED }),
        run,
      ),
  });
