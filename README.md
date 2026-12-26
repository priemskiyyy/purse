# Purse

Credits for apps with costs, for TypeScript: given, held, charged and paid back, and never spent twice. The books are in your own PostgreSQL.

**Not released yet.** Nothing is on npm.

<!-- examples/studio/src/units.ts -->

```ts
/** What is counted, and what everybody gets for nothing. */
export const units = {
  credits: { allow: monthly(50), low: 10 },
  exports: { allow: daily(3) },
};
```

<!-- examples/studio/src/purse.ts -->

```ts
export const purse = new Purse({
  owners: ["user"],
  units,
  store: postgres({ sql }),
});
```

## Work that costs something

`spend` sets units aside, lets the work run, and charges what it used. Work that throws costs nothing.

<!-- examples/studio/src/writeDraft.ts -->

```ts
const draft = await credits.spend(
  { for: `draft:${request}`, most: 50 },
  async () => {
    const { text, credits: used } = await write(prompt);

    return { used, value: text };
  },
);

return match(draft)
  .with({ status: "done" }, ({ value, left }) => `${value} (${left} left)`)
  .with({ status: "short" }, ({ missing }) => `${missing} credits missing`)
  .with({ status: "running" }, () => "one moment, it is being written")
  .with({ status: "already" }, () => "this draft was written before")
  .exhaustive();
```

**The name is what makes it safe.** `draft:42` is paid once, however often somebody clicks, a page asks again, or a job is tried again. Too few credits are an answer and no error, and with `exhaustive` an answer that you forget does not compile.

## Whether you did it right, a test says

`attack` does to your code what customers, networks and servers will do to it: double clicks, a request that is sent again, a model that is down, a server that dies.

<!-- examples/studio/src/writeDraft.test.ts -->

```ts
const findings = await attack(({ credits, request, work }) =>
  writeDraft(
    {
      credits,
      write: async () => ({
        text: "Once upon a time",
        credits: await work(),
      }),
    },
    { request, prompt: "A story" },
  ),
);

expect(findings).toEqual([]);
```

With a new name for each try, it answers:

```text
a double click does the work twice
a double click is paid twice
a request that is sent again does the work again
a request that is sent again is paid again
```

## What it takes care of

- **Two requests at once** never spend the same units. PostgreSQL lets one wait for the other.
- **A server that dies** in the middle keeps nothing: what was set aside comes back after ten minutes, or after `within`.
- **A plan** gives its units when somebody looks. No job has to run at midnight.
- **What ends first is spent first,** so nobody loses what they paid for while a present is still there.
- **A purchase** that the shop tells twice is given once, and one that was paid back is taken once.
- **The log** has every change. `purse check` counts it again and says whether the balances are right.

## Docs

1. [Getting started](docs/getting-started.md): the tables, a purse, the first work, a purchase.
2. [Work](docs/work.md): `spend`, `stream`, `hold` and `charge`, names, time and caps.
3. [Plans](docs/plans.md): what is given by itself, upgrades, and [perk-server](docs/plans.md#perk-server).
4. [Purchases](docs/purchases.md): `give`, `take` and `refund`, and the webhooks of a shop.
5. [Testing](docs/testing.md): `createTestPurse`, `attack` and `stress`.
6. [Looking after it](docs/care.md): what a screen shows, the books, old work, accounts that are deleted, and what it cannot do.
7. [Cloudflare Workers](docs/cloudflare.md): a purse for each request, and visitors who leave.
8. [Another client](docs/another-client.md) of PostgreSQL: two functions, and the ones for Effect.
9. [Another store](docs/another-store.md): seven functions, and the laws that check them.

[A small studio](examples/studio) uses all of it: drafts, a chat, films that are rendered by a job, a page and a shop.

[The playground](examples/playground) is for trying it out: `pnpm build && pnpm playground` opens a page where you click forty times at once, kill servers and crash the database.

## Packages

| Package                                            | What it is                                                                                                              |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| [`@priemskiyyy/purse`](packages/core)              | `Purse`, `monthly`, `weekly`, `daily`. No runtime dependencies. `/testing` has `createTestPurse`, `attack` and `stress` |
| [`@priemskiyyy/purse-postgres`](packages/postgres) | The store in PostgreSQL, for postgres.js, Bun, pg, Kysely, Drizzle and PGlite                                           |
| [`@priemskiyyy/purse-hono`](packages/hono)         | A price in front of a route, and the routes for a screen                                                                |
| [`@priemskiyyy/purse-effect`](packages/effect)     | The same work for Effect. Every reason why it did not run is an error with a tag                                        |
| [`@priemskiyyy/purse-cli`](packages/cli)           | The command `purse`: what somebody has, why it is gone, and whether the books are right                                 |

It stands well beside [Relay](https://github.com/priemskiyyy/relay), which runs the work that takes longer than a request, and needs nothing of it.

## License

MIT
