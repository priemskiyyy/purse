import type { Driver, Row } from "@priemskiyyy/purse-postgres";
import { postgres } from "@priemskiyyy/purse-postgres";
import { Context, Effect } from "effect";
import { SqlClient } from "effect/sql";

export const makeStore = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;

  // Effect keeps the open transaction among the services of whoever runs in it.
  const driver: Driver<Context.Context<never>> = {
    query: async (text, values, tx) => {
      const question = sql.unsafe<Row>(text, values).withoutTransform;
      const rows = await Effect.runPromiseWith(tx ?? Context.empty())(question);

      return [...rows];
    },
    transaction: (run) =>
      Effect.context<never>().pipe(
        Effect.flatMap((tx) => Effect.promise(() => run(tx))),
        sql.withTransaction,
        Effect.runPromise,
      ),
  };

  return postgres({ driver });
});
