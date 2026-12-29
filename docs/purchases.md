# Purchases

| Call                          | For                                                                 |
| ----------------------------- | ------------------------------------------------------------------- |
| `give(units, { for, until })` | a purchase or a present. `until: null` never ends                   |
| `take({ for })`               | the purchase was paid back. `for` is the name that it was given for |
| `refund({ for })`             | the work was paid, and was no good. `for` is the name of the work   |

Each of them counts once under its name, and takes a `tx`. `until` is a `Date` or milliseconds, and [never seconds or a duration](plans.md). An end that is over already is taken too, as when a shop tells an old purchase late: the answer is `given`, and `left` says what there is without it.

<!-- examples/guide/src/books.test.ts -->

```ts
await credits.give(1_000, { for: "purchase:pi_1", until: null });

expect(
  await credits.give(1_000, { for: "purchase:pi_1", until: null }),
).toEqual({ status: "already" });

await credits.spend({ for: "draft:1", cost: 300 }, async () => null);

expect(await credits.take({ for: "purchase:pi_1" })).toEqual({
  status: "taken",
  units: 700,
  missing: 300,
});
```

`missing` was spent, held or over already. A balance is never below zero, so nobody owes you units. What was held of the purchase does not come back to the customer later either.

A purchase that was taken is not given again, however late the shop tells it once more.

A refund gives the units back where they came from:

<!-- examples/guide/src/books.test.ts -->

```ts
expect(await credits.refund({ for: "draft:42" })).toEqual({
  status: "refunded",
  units: 4,
  ended: 0,
});
```

`ended` are those that have nowhere to go: their month is over, or their purchase was paid back. They do not come back.

The name stays closed. Work that is done once more after a refund needs a new one.

## The webhooks of a shop

Name the purchase after the **payment**, and not after the event. A shop may tell one payment in two events.

This is the work of a webhook with [Dock](https://github.com/priemskiyyy/relay/tree/main/packages/dock), which checks the signature and stores what came before it answers. `finish` is the transaction that ends the job:

<!-- examples/studio/src/webhooks.work.ts -->

```ts
"payment_intent.succeeded": async ({ id, metadata }, { finish }) => {
  const { credits } = balanceOf(metadata.user);

  await finish((tx) =>
    credits.give(metadata.credits, {
      for: `purchase:${id}`,
      until: null,
      tx,
    }),
  );
},
```

**Webhooks come in any order.** When the money goes back before the purchase was told, `take` says `unknown`, and the job tries again:

<!-- examples/studio/src/webhooks.work.ts -->

```ts
await finish(async (tx) => {
  const { status } = await credits.take({ for: `purchase:${id}`, tx });

  // Webhooks come in any order. This one is tried again, and by then the purchase is there.
  if (status === "unknown") {
    throw new Error(`the purchase ${id} was not told yet`);
  }
});
```

**A shop may never tell you at all.** Dock asks Stripe for what it has listed and you have not heard, and does it now:

<!-- examples/studio/src/webhooks.work.ts -->

```ts
missed: (asked) => stripe.listEvents(asked),
```

A purchase that comes both ways is still given once, because it has the name of its payment.

Without a job queue, answer the shop with a 500, and it tells you again.

How many units a payment buys is for your server to say. Write it into the metadata when you open the checkout, and never read it from the page.

Next: [testing](testing.md).
