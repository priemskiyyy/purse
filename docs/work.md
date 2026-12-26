# Work

| The work                                            | Call                                              |
| --------------------------------------------------- | ------------------------------------------------- |
| begins and ends in one function, the price is known | `spend({ for, cost }, work)`                      |
| the same, and only the work knows its price         | `spend({ for, most }, work)`                      |
| comes piece by piece                                | `stream({ for, most }, work)`                     |
| begins here and ends somewhere else, as in a job    | `hold({ for, most })`, then `charge` or `release` |

## What comes back

| `status`    | Means                                                                                   |
| ----------- | --------------------------------------------------------------------------------------- |
| `"done"`    | it ran and is paid. `value`, `used`, `left`, `warning` and `lost`                       |
| `"short"`   | too little is there, and nothing ran. `left` and `missing`. Show the paywall            |
| `"running"` | the same name is at work right now, `until` then at most. A double click                |
| `"already"` | this name was paid before, `used` that much, and did not run again. Show what you saved |
| `"over"`    | the [cap](#caps) has no room. Only work with a `cap` can hear it                        |

Work that throws is let go. It costs nothing, may run again under its name, and its error reaches you as it is.

Work that returns a value is paid, also when the value says that it failed. So let it throw.

The type sees to it that you handle each `status` that you look at. It cannot see an `await credits.hold(…)` whose answer nobody reads.

`lost` is what was used beyond `most`. The customer never pays more than what was held, so choose `most` as large as it can get. What is not used goes back at once.

## Names

`for` is a kind, a colon and an id. It is the only thing that keeps a customer from paying twice, so:

- **Take an id that outlives the try**: of the request, of the row, of the job. `crypto.randomUUID()` beside the call is a new name each time, and pays each time.
- **Put the id into it.** `"draft:new"` is one name for all, and only the first draft ever runs. A name that ends with `undefined`, `null` or `NaN` is refused, and so is one with a blank id.
- **The kind is for you.** The log shows it, and `used` counts by it.

The same name in another unit, or for another customer, is another name. So when two could pay, such as a team and its member, decide once and write it beside the request. A retry that decides again may find the other one able to pay, and then both have paid:

<!-- examples/guide/src/teams.test.ts -->

```ts
const wanted = (await canPay(cost)) ? "team" : "user";
// Decided once. In a table that is `insert ... on conflict do nothing`, and then a look at what is there.
const payer = payers.get(request) ?? wanted;

payers.set(request, payer);
```

## A stream

<!-- examples/studio/src/openChat.ts -->

```ts
credits.stream({ for: `chat:${request}`, most: 50 }, async function* (cost) {
  for await (const { text, credits: used } of words(prompt)) {
    cost.add(used);
    yield text;
  }
});
```

`{ status: "open", value, done }`, or one of the reasons above. Read `value` to its end, or stop in the middle. Only then does `done` answer, so do not wait for it before. A stream that never calls `cost.add` is free.

Nobody has to read to the end. Whoever closes the page pays for what was made until then, and `done` says what was paid in the end.

**But somebody has to stop reading.** Many servers go on writing when the page is closed, and every word that is read from `value` costs. So look whether somebody is still there. This is Hono:

<!-- examples/studio/src/sendChat.ts -->

```ts
streamText(context, async (page) => {
  for await (const word of value) {
    await page.write(word);

    // Hono goes on when nobody reads, and each word costs.
    if (page.aborted) {
      return;
    }
  }
});
```

On Cloudflare Workers this is not enough: [ask it to wait](cloudflare.md#whoever-leaves), or whoever leaves pays nothing.

For every other server, let the page ask for each word. Then nothing is written before somebody reads it, and whoever leaves ends it. Answer with `new Response(body)`:

<!-- examples/studio/src/answerChat.ts -->

```ts
const body = new ReadableStream<Uint8Array>({
  pull: async (page) => {
    const { done, value: word } = await value.next();

    if (done === true) {
      page.close();

      return;
    }

    page.enqueue(encoder.encode(word));
  },
  cancel: async () => {
    await value.return();
  },
});
```

When it breaks, what was made until then is paid, and the error reaches whoever reads. When nothing was made, it costs nothing and may be tried again.

## Work that ends somewhere else

A film takes longer than a request. So the request holds the credits and orders the work in one transaction, and the page knows at once whether somebody can pay:

<!-- examples/studio/src/orderFilm.ts -->

```ts
const held = await credits.hold({
  for: `film:${film.id}`,
  most: 40,
  within: "1h",
  tx,
});

if (held.status === "held") {
  await jobs.film(film, { tx });
}
```

The job does the work, and pays in the transaction that saves the film. `finish` is of [Relay](https://github.com/priemskiyyy/relay), and any transaction of yours will do:

<!-- examples/studio/src/film.work.ts -->

```ts
// A job that is tried again gets the same hold, with a new time.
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

- **`hold` with the same name is the same hold,** with more time and with the `most` that it began with. That is what a job wants that is tried again. For work that must not run twice at once, `isAlone: true` says `running` instead.
- **`charge` is final.** Asked again, it says the same and takes nothing more. `unknown` means that nothing was held under this name, or that it was let go.
- **`release({ for })`** lets go. The work did not happen, and may be tried again.
- **`tx`** is a transaction of your own client. With it, the units and your rows are written together, or not at all. The balance stays locked until your transaction ends, so do not call a model in it.

**In a transaction of yours, give `tx` to every call.** A call without it takes another connection. When it is about a balance that your transaction holds, it waits for the end of your transaction, and your transaction waits for it. PostgreSQL cannot see that the two are one, so nothing ends it but a `lock_timeout` of yours.

## Time

`within` says how long work may take, and ten minutes are the default. After that its server counts as dead: the units go back, and the name may run again.

A charge that comes later than that still takes what it can get, and says in `lost` what it could not. So choose `within` longer than the work ever takes. For a job, choose it longer than one try and the wait before the next.

## Caps

At most so many for one name in each `day`, `week` or `month`. A member of a team spends what the team has, and not all of it:

<!-- examples/guide/src/teams.test.ts -->

```ts
const drawn = await credits.spend(
  {
    for: `drawing:${request}`,
    cost,
    cap: { name: "member:bob", units: 200, every: "month" },
  },
  async () => "a cat",
);
```

With a `cap`, `"over"` is one more answer that you have to handle. Without one it is not in the type. What is held counts for the cap, too, and `"over"` says how much of it is left.

It is no limit on how often somebody may ask.

Next: [plans](plans.md).
