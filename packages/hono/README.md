# @priemskiyyy/purse-hono

Credits in Hono: a price in front of a route, and what the screen shows. It belongs to [Purse](https://github.com/priemskiyyy/purse).

<!-- examples/studio/src/server.ts -->

```ts
const { spend, refuse, routes } = hono({
  purse,
  owner: (context: Context<Env>) => ({
    type: "user",
    id: context.get("user"),
  }),
});
```

<!-- examples/studio/src/server.ts -->

```ts
const paid = new Hono<Env>().route("/purse", routes).post(
  "/exports/:id",
  spend("exports", {
    cost: 1,
    for: ({ req }) => `export:${req.param("id")}`,
  }),
  (context) => context.json({ url: `/files/${context.req.param("id")}.pdf` }),
);
```

## `spend`

It holds, lets the route run, and charges. An answer from 400 on and a route that throws cost nothing, and may be tried again.

| Answer | When                                                                   |
| ------ | ---------------------------------------------------------------------- |
| 402    | `short` with `left` and `missing`, or `over` with `left`               |
| 409    | `running` with `until`: a double click. `already` with `used`: a retry |

The body is the answer that `credits.spend` would give in your own code, with the `unit` beside it: `{ "status": "short", "unit": "credits", "left": 3, "missing": 2 }`. `Refusal` is the type of all four, and the client of Hono knows which one comes with 402 and which with 409. Without a `cap` there is no `over` in it.

- `cost` is a number, or a function that asks. It has to be known before the route runs. For work that knows its price afterwards, use `credits.spend({ most })` in the route.
- `for` is the name of the request. Take it from something that stays the same when the page asks again. `export:undefined` would be one request for everybody, so it is a 400, as every other name that Purse refuses. That one is thrown as an `HTTPException` of Hono. If your app has an `onError`, let it answer with `error.getResponse()` for those, or it makes a 500 of it.
- `within` is for a route that takes longer than ten minutes.
- HEAD is answered with nothing, and costs nothing. Hono sends it to the route of GET.
- An answer that is a stream is paid when it begins. For one that costs what was made, use `credits.stream` in the route, and [stop when nobody reads](https://github.com/priemskiyyy/purse/blob/main/docs/work.md#a-stream). Hono goes on writing.
- On [Cloudflare Workers](https://github.com/priemskiyyy/purse/blob/main/docs/cloudflare.md), `spend` asks the runtime to wait until the units are paid, also when the visitor has left. A stream has to ask for itself.

## `refuse`

The same answers for a route that spends by itself, because it knows its price only afterwards. It takes every answer but the good one:

<!-- examples/studio/src/server.ts -->

```ts
if (ordered.status !== "held") {
  return refuse(context, "credits", ordered);
}

return context.json({ id }, 202);
```

## `routes`

| Route               | What                                                                                                    |
| ------------------- | ------------------------------------------------------------------------------------------------------- |
| `GET /`             | `state()` of every unit: what is left, held, given, and under way                                       |
| `GET /credits/log`  | a list of what happened, the newest first. Read on with `?before=<id>`                                  |
| `GET /credits/used` | a list of what was used by day and by kind, for a chart. `?last=7d` for other than the last thirty days |

All of them are about whoever asks. Every moment is written in milliseconds, here and in `until` of a refusal, so `new Date(until)` is the `Date` that your own code would get. `before` takes the `id` of a line and not its `at`, which is a number as well. A unit that does not exist is a 404, a question that means nothing is a 400, and both say `RouteError`. That one has a `code` and no `status`, as a `PurseError`: whoever built the screen made a mistake, and nobody was refused.

Protect `routes` with your session, as everything else. `owner` has to take the user from there, and never from what was sent.

The oldest Hono that is tested is 4.10.0.

## License

MIT
