# Testing

`@priemskiyyy/purse/testing` works in Vitest, in the runner of Bun, and in every other one.

## createTestPurse

It has the units of your app, books in memory, and a clock that moves when you say so. Give it your `purse`, or its options when the file of your purse opens a database:

<!-- examples/studio/src/writeDraft.test.ts -->

```ts
const books = createTestPurse({ options: { owners: ["user"], units } });
const { credits } = books.customer("ada");
```

<!-- examples/studio/src/writeDraft.test.ts -->

```ts
expect(await ask()).toBe("50 credits missing");
books.advance("31d");
expect(await ask()).toBe("Once upon a time (38 left)");
```

It is noon on January 10, 2027 there, or whatever you say as a second argument: `createTestPurse(purse, { now: "2027-01-20T12:00:00Z" })`. `Date` is not a part of it, and `allow` is not told what time it is. So for a plan that changes, let `allow` read it from something that the test can change, as [the plans of the guide](../examples/guide/src/changes.test.ts) do.

It takes the `tx` of any database and does not look at it. One of its own is `{ undo: [] }`, as in [Relay's simulation](https://github.com/priemskiyyy/relay/blob/main/docs/testing.md), so both roll back together there.

## attack

`attack` runs your code with customers, networks and servers as they are. `request` stands for the id of the request, another one each time, and `work` for the model: it says how many units it used, and is what breaks.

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

It says what a customer or your bill would see:

| What happens                               | What may go wrong                                                                                      |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| a request                                  | the work costs something else than what it used, credits stay aside, somebody who can pay gets nothing |
| a double click                             | it does the work twice, or is paid twice                                                               |
| the same request, sent again               | it does the work again, or is paid again                                                               |
| a second request                           | it is taken for the first one                                                                          |
| somebody without credits                   | they get the work                                                                                      |
| four requests at once, and credits for two | they get more than there is                                                                            |
| the model is down                          | it is paid, keeps credits aside, or cannot be tried again                                              |
| the server dies                            | credits are kept for more than a day                                                                   |

Attack every function that spends. It takes less than a tenth of a second.

**Say the price when it is fixed.** `work` says that it used 5, and `attack` expects that 5 are paid. When your code has a `cost` of its own, give the same one, or you hear that `the work costs something else than what it used`. This is a route of [`purse-hono`](../packages/hono/README.md), and [`purse-effect`](../packages/effect/README.md) shows the same for a service:

<!-- examples/studio/src/routes.test.ts -->

```ts
const findings = await attack(
  async ({ credits, request, work }) => {
    const { spend } = hono({
      // The books of the attack, for the unit that the route takes.
      purse: { for: () => ({ exports: credits }) },
      owner: () => ({ type: "user", id: "ada" }),
    });

    const app = new Hono().post(
      "/exports/:id",
      spend("exports", {
        cost: 1,
        for: (context) => `export:${context.req.param("id")}`,
      }),
      async (context) => context.json({ used: await work() }),
    );

    await app.request(`/exports/${request}`, { method: "POST" });
  },
  { cost: 1 },
);

expect(findings).toEqual([]);
```

For work with `hold` and `charge` in a job, the `attack` of Relay is the right one. The studio [uses both](../examples/studio/src/work.test.ts).

## stress

`attack` is one customer in memory. `stress` is many at once on your own store, with the pool and the settings of your app:

<!-- examples/studio/src/server.test.ts -->

```ts
const report = await stress(
  ({ credits: balance, request, work }) =>
    writeDraft(
      {
        credits: balance,
        write: async () => ({ text: "", credits: await work() }),
      },
      { request, prompt: "A story" },
    ),
  { purse, owner: "user", unit: "credits", times: 200, atOnce: 20 },
);

expect(report).toMatchObject({ findings: [], problems: [] });
```

Three of ten requests are in trouble: a double click, a retry, or work that breaks. Every second customer can pay for half of their requests only, unless the plan gives more. At the end it adds up the log, and compares it with the work that was done.

- `findings` is what is wrong with the books. It should be empty.
- `problems` is what your code threw, such as a pool that ran out of connections.
- `perSecond` and `waited` say how fast it was. `waited` does not count the work.

`times`, `atOnce`, `customers` and `seed` say how hard it is, and `cost` is the fixed price of your code, as in `attack`. It makes up its customers and forgets them, but it is as much work for a database as real ones. Use one that is there for tests.

[`purse stress`](../packages/cli/README.md) does the same from a terminal, without your code.

Next: [looking after it](care.md).
