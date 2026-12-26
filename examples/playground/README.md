# The playground

Four servers, one PostgreSQL and a page. Each server asks the books with another client: postgres.js, pg, Kysely and Drizzle.

```sh
pnpm build
pnpm playground
```

Then open http://127.0.0.1:4100, spend, click forty times at once, pay something back, kill a server, and crash PostgreSQL. `?user=eva` is another customer. It starts a PostgreSQL of its own and throws it away at the end, so it never sees a database of yours.

[`playground.test.ts`](src/playground.test.ts) does all of that by itself, through the same door:

```sh
pnpm test:unit examples/playground
```

At its end, 240 requests are on their way while servers die and PostgreSQL crashes. Each page that heard no answer asks again with the same name. Then it compares the books with what the model did: every request was paid once, and nobody paid for work that was not done.

| File                                             | What                                                             |
| ------------------------------------------------ | ---------------------------------------------------------------- |
| [`playground.mjs`](../../scripts/playground.mjs) | the database, the servers, and the door in front of them         |
| [`openStore.ts`](src/openStore.ts)               | the same books with each of four clients                         |
| [`app.ts`](src/app.ts)                           | every way to spend: fixed prices, measured ones, chats and teams |
| [`paint.ts`](src/paint.ts)                       | the same with Effect                                             |
| [`shop.ts`](src/shop.ts)                         | purchases, told in any order and as often as the shop wants      |
| [`readPlan.ts`](src/readPlan.ts)                 | a plan that comes from a table                                   |
