# Cloudflare Workers

Purse runs there, over a PostgreSQL behind [Hyperdrive](https://developers.cloudflare.com/hyperdrive/). There is no store for D1. Two things are different from a server of your own.

## A purse for each request

A connection belongs to the request that opened it. A purse that is made once, for all requests, answers the first one and fails in the next. So make it when somebody asks. That is quick, because Hyperdrive keeps the connections to your database:

<!-- examples/cloudflare/src/openPurse.ts -->

```ts
export const openPurse = () =>
  new Purse({
    owners: ["user"],
    units: {
      credits: { allow: monthly(100) },
      exports: { allow: daily(3) },
    },
    store: pg({
      pool: new Pool({ connectionString: env.DB.connectionString, max: 5 }),
    }),
  });
```

- `env` is from `cloudflare:workers`, and `DB` is the name of your Hyperdrive.
- Cloudflare lets a request open six connections at once. With `max: 5` one is left for your model.
- **Take pg there, and not postgres.js.** Purse asks postgres.js without prepared statements, and Cloudflare warns that Hyperdrive may hang on that. pg sends each question in one piece.

[`hono()`](../packages/hono/README.md) takes anything that has a `for`, and calls it once for each request:

<!-- examples/cloudflare/src/server.ts -->

```ts
const { spend, refuse, routes } = hono({
  purse: { for: (owner: Owner<"user">) => openPurse().for(owner) },
  owner: (context: Context<Env>) => ({ type: "user", id: context.get("user") }),
});
```

## Whoever leaves

When a visitor closes the page, Cloudflare may stop everything that their request still does. Then nobody charges: the units stay held until their time is over, come back, and **what was written until then was free**. So ask it to wait until the stream is paid:

<!-- examples/cloudflare/src/server.ts -->

```ts
// Without this, whoever leaves early pays nothing.
context.executionCtx.waitUntil(chat.done);
```

`chat` is what `credits.stream` answered. Stop reading as [on every other server](work.md#a-stream), or the words go on.

- `spend` of `purse-hono`, in front of a route, asks by itself.
- For `credits.spend` in a route of yours, give `waitUntil` the promise that it returns.
- **Cloudflare waits for half a minute, and not longer.** For work that may take more, hold the credits in the request, and do the work and `charge` in a queue or a workflow. That is [work that ends somewhere else](work.md#work-that-ends-somewhere-else).

Next: [another client](another-client.md).
