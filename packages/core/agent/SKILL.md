---
name: purse
description: Charge for work with Purse (@priemskiyyy/purse), credits for apps with costs. Use when writing, changing or reviewing code that imports from @priemskiyyy/purse. Also when a project with Purse calls a model or anything else that costs money per use, or sells, gives or refunds credits.
---

# Purse

Purse keeps the credits of customers: a hold before the work, a charge after it, and a name that makes every retry harmless. It keeps no money and knows no prices.

This skill ships inside the package, so it describes the version that is installed.

## The three rules

1. **Always `spend`.** Never look at `left()` and charge later: between the two, another request spends the same credits. `stream` for an answer piece by piece, and `hold` with `charge` only when the work ends in another process.
2. **Always a name with an id that outlives the try.** `draft:${request}`, where the page makes `request` once and sends it again with a retry. Never `randomUUID()` beside the call, never a name without an id, never the text of the prompt.
3. **Always `attack`.** Every function that spends gets one test with it.

## Spend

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

- `cost` instead of `most` when the price is known before. Then the work returns its value alone.
- `most` is the largest price that the work can have. The customer never pays more, and gets the rest back at once.
- Handle every `status`, with `match(...).exhaustive()` or a `switch` that the compiler checks. With `cap` there is one more, `"over"`.
- Work that throws costs nothing and may run again. Do not catch its error to return a value: that is paid.
- `within` is longer than the work ever takes. Ten minutes are the default.
- `credits` in the arguments of a function is a `Balance`.
- Whoever sends a `stream` to a page stops reading `value` when the page is closed, as in `if (page.aborted) return;`. Each word that is read costs. For a `Response`, write a `ReadableStream` whose `pull` asks for the next word and whose `cancel` calls `value.return()`. `ReadableStream.from(value)` is not enough: a body takes bytes, and texts leave the units held. On Cloudflare Workers, also give `done` to `waitUntil`, or whoever leaves pays nothing, and make the purse once for each request.
- When two could pay, a team or its member, decide once and save it with the request. The same name for another customer is another name.
- `"already"` does not have the value. Save what the work made under the same id, and answer with that.
- The owner comes from the session, and never from what was sent.

## In a job

The request holds and orders in one transaction. The job holds again under the same name, which is the same hold, and charges in the transaction that saves its result.

<!-- examples/studio/src/film.work.ts -->

```ts
const held = await credits.hold({ for: `film:${id}`, most: 40 });

if (held.status !== "held") {
  return fail(`the credits said ${held.status}`);
}

const { url, credits: used } = await camera.render(script, { key: id });

// Saved, paid and done together, or none of it.
await finish(async (tx) => {
  await db.saveFilm(tx, id, url);
  await credits.charge({ for: `film:${id}`, used, tx });
});
```

Never call a model in a transaction with `tx`: the balance is locked until it ends. Give `tx` to every call in that transaction: one without it waits for the transaction, which waits for it.

## Purchases

<!-- examples/studio/src/webhooks.work.ts -->

```ts
await finish((tx) =>
  credits.give(metadata.credits, {
    for: `purchase:${id}`,
    until: null,
    tx,
  }),
);
```

- The name has the id of the **payment**, and not of the event.
- `until` is a `Date`, milliseconds such as `Date.now() + 3_600_000`, or `null` for never. It is no duration. Stripe gives seconds, so multiply them by 1000.
- `give` only behind a webhook whose signature was checked.
- `take({ for: "purchase:…" })` when the money went back. `"unknown"` means that the purchase was not told yet: fail, so that it is tried again.
- `refund({ for: "draft:…" })` when paid work was no good.
- What a plan gives is `allow` of the unit, and no job at midnight.

## Test

<!-- examples/studio/src/writeDraft.test.ts -->

```ts
const books = createTestPurse({ options: { owners: ["user"], units } });
const { credits } = books.customer("ada");
```

`books.advance("31d")` moves the clock. The code under test takes `credits` as an argument. Then attack it:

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

When the code has a fixed `cost`, give it: `attack(act, { cost: 10 })`. A finding is a sentence about a customer or a bill. Fix the code, and never the test. `stress` from the same import does it with many customers at once, on a database for tests.

## Do not

- write into the tables `purse_*`. `purse check` finds it.
- keep a second counter of credits beside Purse, or a cache of `left()` that decides something.
- count money, or fractions. Units are whole numbers.
- use it as a rate limit.

## Review

- Does each name have an id that is still the same when the request is sent again?
- Is `most` really the most, and `within` really longer than the work?
- Is anything paid that failed, because its error became a value?
- Is every `match` exhaustive, without `otherwise`?
- Is there an `attack` for it?
