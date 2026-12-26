# @priemskiyyy/purse-postgres

The PostgreSQL store of [Purse](https://github.com/priemskiyyy/purse). The books are in four tables, in the database of your app: `purse_accounts`, `purse_grants`, `purse_holds` and `purse_log`.

No runtime dependencies, ESM only. PostgreSQL 15 or newer.

**Not released yet.**

## The tables

`schema` is their SQL. Run it once, as a migration of yours.

## Your client

| Client                                              | Store                             | `tx` is                        |
| --------------------------------------------------- | --------------------------------- | ------------------------------ |
| [postgres.js](https://github.com/porsager/postgres) | `postgres({ sql })`               | the `sql` of `sql.begin`       |
| [Bun](https://bun.sh/docs/api/sql)                  | `postgres({ sql })`               | the `tx` of `sql.begin`        |
| [pg](https://node-postgres.com)                     | `pg({ pool })` from `/pg`         | a client that has begun        |
| [Kysely](https://kysely.dev)                        | `kysely({ db })` from `/kysely`   | the `tx` of `db.transaction()` |
| [Drizzle](https://orm.drizzle.team)                 | `drizzle({ db })` from `/drizzle` | the `tx` of `db.transaction`   |
| [PGlite](https://pglite.dev)                        | `pglite({ db })` from `/pglite`   | the `tx` of `db.transaction`   |
| any other, also [Effect](https://effect.website)    | `postgres({ driver })`            | what you say                   |

For another client, [write two functions](https://github.com/priemskiyyy/purse/blob/main/docs/another-client.md). The one for the SQL client of Effect is there.

A transaction is always the one of your own client, so your rows and the credits are written together. PgBouncer may stand in between, also when it hands out connections by transaction.

The oldest clients that are tested are postgres.js 4.0.0, pg 8.11.0, Kysely 0.28.11, Drizzle 0.44.0, PGlite 0.3.0 and Bun 1.4.5. Drizzle 1 is not finished, and its 1.0.0-rc.6 passes, too.

**On Cloudflare Workers, take pg,** and open it for each request. [The docs](https://github.com/priemskiyyy/purse/blob/main/docs/cloudflare.md) say why.

**Do not use postgres.js 3.** When a connection breaks in the middle of a transaction, it may throw where nobody can catch it, and Node ends the process. This happens without Purse, too, and version 4 does not do it.

## When connections break

When PostgreSQL starts again, all connections break. A transaction that was open is rolled back, and its call throws. Ask again with the same name: work that was held or paid is known.

**Leave `synchronous_commit` on.** Without it, PostgreSQL says that something is saved before it is. After a crash the last moments are forgotten, and with them a purchase that the shop will not tell again.

pg tells a pool about each connection that broke while nobody used it. When nobody listens, Node ends the process. `pg({ pool })` listens itself, also to the connections that you take from this pool. Below Kysely and Drizzle it cannot, so listen to both:

<!-- examples/guide/src/clients.test.ts -->

```ts
pool.on("error", report);
pool.on("connect", (client) => client.on("error", report));
```

`report` is yours. It may do nothing, because the next question gets a new connection.

## License

MIT
