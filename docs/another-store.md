# Another store

For [another client of PostgreSQL](another-client.md), you need no new store.

A store for another database has seven functions, and decides nothing. `change` is the one that matters: it lets one change of a balance happen at a time, gives it what it needs to know, and writes what it says, all or nothing. The types `Store` and `Need` say what each of them has to do, and [`memory()`](../packages/core/src/utils/memory.ts) is the shortest one. Take from it what is read and written, and not how: it runs in one process, so nobody waits there for an open transaction, everybody sees what such a one wrote, and its clock goes back when yours does.

## The laws

`testPurseStore` says whether yours is right. It asks for each thing that a store decides by itself, and lives random lives beside `memory()`, where every answer has to be the same:

<!-- examples/guide/src/store.test.ts -->

```ts
testPurseStore({
  name: "mine",
  test,
  create: async () => {
    const { store, clock } = await openStore();

    return {
      store,
      advance: async (length) => {
        clock.time += length;
      },
      now: async () => new Date(clock.time),
      // Or a function that runs something in a transaction of your database.
      transaction: null,
    };
  },
});
```

- **`test`** is that of your runner.
- **`create`** opens a store. The database may be the same for all laws, because each of them has an owner of its own. Then they have to run one after the other.
- **The clock** has to be the one of the database, and not of the server: two servers never agree. To move it in a test, put what has passed into a table and add it wherever your store asks for the time. [Ours for PostgreSQL](../packages/postgres/src/testing/clock.fixture.ts) is a table and a function.
- **Time.** The longest law asks the database about 500 times, one after the other. When yours is more than a few milliseconds away, give your runner more than 5 seconds for a test, as with `--testTimeout=30000` in Vitest. A law that ran out of time goes on, moves the clock of the next one, and makes that one fail too.
- **`transaction`** should not stay `null` when your store takes a `tx`: the laws about transactions say nothing then, and are green. If TypeScript does not find out what a `tx` is, say it: `testPurseStore<Transaction>({ … })`.

## What no law can see

The laws run in one process, and never stop one in the middle. So try these yourself:

1. **Two processes.** Give one customer 100 units, and let two processes spend one at a time until nothing is left. Together they get 100. A store that forgets its lock passes every law when its database answers at once, as SQLite does, and fails here.
2. **A process that dies while it writes.** Kill it, and ask `purse.check()`. It says `[]`.
3. **Somebody who looks while a transaction is open.** `left()` without the `tx` answers at once. If it waits, one transaction that takes long stops every page that shows a balance.
4. **A clock that is set back.** Set it back by a minute between two changes of one balance. The second one still gets a time that is not before the first.
5. **Many at once,** with [`stress`](testing.md#stress). The laws do up to fifty things at the same time, and not for long.
