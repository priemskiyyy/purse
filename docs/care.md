# Looking after it

## What a screen shows

| Call                             | What                                                                               |
| -------------------------------- | ---------------------------------------------------------------------------------- |
| `credits.left()`                 | a number, or `"unlimited"`                                                         |
| `credits.state()`                | `left`, `held`, what there is and until when, and the work under way               |
| `credits.log({ limit, before })` | everything that happened, the newest first                                         |
| `credits.used({ last: "30d" })`  | what was used by day and by kind, for a chart. Work that was refunded is not in it |

A line of the log has one of these kinds:

| `kind`                      | What happened                                          |
| --------------------------- | ------------------------------------------------------ |
| `give`, `raise`             | units came, or a better plan added some                |
| `take`                      | a purchase was paid back                               |
| `hold`, `charge`, `release` | work began, was paid, or was let go                    |
| `late`                      | nobody heard of work within its time, so it was let go |
| `end`                       | units ended, and nobody had used them                  |
| `refund`                    | paid work was no good, and its units came back         |

All of these calls wait for nobody and write nothing, so they are cheap enough for every page.

<!-- examples/guide/src/books.test.ts -->

```ts
expect(await credits.state()).toMatchObject({
  left: 6,
  held: 4,
  grants: [{ for: "gift:welcome", units: 10, left: 6, until: null }],
  holds: [{ for: "draft:43", most: 4 }],
});
```

[`purse-hono`](../packages/hono/README.md) has routes with the same answers.

Do not ask `left()` first and `spend` afterwards. In between, somebody else may have spent it. `spend` says `"short"`, and that is the only answer that counts.

## The books

`purse.check()` adds up the log of every balance and compares it with what is there. It should always be empty:

<!-- examples/guide/src/books.test.ts -->

```ts
expect(await purse.check()).toEqual([]);
expect(await purse.tidy("90d")).toBe(1);
```

It reads the whole log. Let it run once a night: [`purse check`](../packages/cli/README.md) ends with 1 when something is wrong. Then somebody wrote into the tables by hand, or there is a mistake in Purse, and we want to hear of it.

`purse.tidy("90d")` forgets closed work that nothing happened to for this long, and grants that ended and are empty. The log stays. After that, a name from then would run again, so nothing younger than 35 days can go.

`purse.forget(owner)` is for an account that is deleted. Nothing stays, the log included.

[The command](../packages/cli/README.md) also shows what somebody has and why it is gone, and gives a present.

## What it cannot do

- **One balance does one thing at a time.** On a small machine that is about 150 pieces of work a second for one customer, and about 1,000 for many. `purse stress` says how many it is on yours.
- **Two balances in one transaction of yours** can wait for each other. Always take them in the same order.
- **Credits cannot move** from a user to a team.
- **A limit on how often somebody may ask** is something else, and so are prices, invoices and payments.

Next: [Cloudflare Workers](cloudflare.md).
