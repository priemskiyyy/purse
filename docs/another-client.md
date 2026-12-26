# Another client

For a client of PostgreSQL that has no function here, you write two, and `postgres({ driver })` takes them. The type `Driver` says the same.

| Function                  | What it does                                                                                                                                                               |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `query(text, values, tx)` | asks with `$1` and `$2` in the text, and gives an array of rows. `tx` is `null` outside of a transaction                                                                   |
| `transaction(run)`        | begins one, gives it to `run`, commits when `run` is done, and rolls back when it throws. It has to be `read committed`, which PostgreSQL takes when nobody says otherwise |

Purse asks only for texts, so it does not matter how your client reads dates or big numbers. The names of the columns have to stay as they are.

## Effect

This is the one for the `SqlClient` of [Effect](https://effect.website), as `@effect/sql-pg` gives it:

<!-- examples/guide/src/makeStore.ts -->

```ts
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
```

So a `tx` is what `Effect.context()` gives inside of `sql.withTransaction`. The `credits` of [`@priemskiyyy/purse-effect`](../packages/effect/README.md) take it in `ask`, and then the charge and your row are saved together, or neither:

<!-- examples/guide/src/makeStore.test.ts -->

```ts
const saveDraft = Effect.fn("saveDraft")(function* (
  draft: string,
  text: string,
) {
  const sql = yield* SqlClient.SqlClient;
  const tx = yield* Effect.context<never>();

  yield* credits.ask((mine) =>
    mine.charge({ for: `draft:${draft}`, used: text.length, tx }),
  );
  yield* sql`insert into drafts (id, text) values (${draft}, ${text})`;
});

const finishDraft = (draft: string, text: string) =>
  SqlClient.SqlClient.pipe(
    Effect.flatMap((sql) => sql.withTransaction(saveDraft(draft, text))),
  );
```

Without `sql.withTransaction` around it, the charge throws and nothing is saved. Drizzle over Effect runs in the same transaction, when it is made from the same client.

## Whether it works

Give it to `testPurseStore`, as [another store](another-store.md#the-laws). It has everything that a store has to keep, and lives random lives beside the store in memory. A `query` that forgets its `tx` fails there at once.

Next: [another store](another-store.md).
