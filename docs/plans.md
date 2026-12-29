# Plans

`allow` is what somebody gets by itself, again and again.

| `allow`                   | Gives                                                                                     |
| ------------------------- | ----------------------------------------------------------------------------------------- |
| `daily(3)`, `weekly(3)`   | so many each day, or each week from Monday on                                             |
| `monthly(50)`             | so many each month, from the first                                                        |
| `monthly(500, { since })` | the same, but a month begins on the day and at the time of `since`                        |
| `monthly("unlimited")`    | as much as they want. It is still counted                                                 |
| `{ units: 100, until }`   | once, until this date                                                                     |
| a function                | one of these, or `null` for nothing new. It is given the owner, and may ask your database |

**No job has to run.** The units are given when somebody looks or spends, so a customer who does not come costs nothing.

**They do not add up.** What is left at the end of a day is gone, and the next day begins with three again. What somebody bought stays, because `give` takes its own end.

**What ends first is spent first.** So a plan is used up before a purchase that never ends.

Days, weeks and months are those of UTC. A time zone of the customer could be moved to get a second day.

`since` and `until` are a `Date`, or milliseconds as `Date.now()` gives them. Stripe counts in seconds, so write `until: seconds * 1_000`. A number below 1,000,000,000,000, which is September 9, 2001, is refused, because it is something else: seconds, or a duration, for which you write `Date.now() + duration`. If you do mean a day that long ago, write a `Date`.

## Another plan

The function is asked again each time, so a better plan works at once. What was left of the old one stays until its end, when something was spent since it began.

This is what somebody has who changes on January 20:

| Before                                  | Then        | At once | Feb 1 | Feb 15 | Feb 20 |
| --------------------------------------- | ----------- | ------- | ----- | ------ | ------ |
| 100 until February 15, 40 used          | 500 a month | 560     | 560   | 500    | 500    |
| 100 until February 15, all used         | 500 a month | 500     | 500   | 500    | 500    |
| 100 until February 15, 40 used          | 20 a month  | 80      | 60    | 20     | 20     |
| 500 a month, 100 used                   | 20 a month  | 400     | 20    | 20     | 20     |
| 500 a month since January 20, 100 used  | 20 a month  | 420     | 400   | 400    | 20     |
| 500 a month since January 20, none used | 20 a month  | 20      | 20    | 20     | 20     |

[A test](../examples/guide/src/changes.test.ts) has the same rows. The rules behind them:

- **The same end:** more units add the difference, so 5 of 20 used, and 500 now, are 495. Fewer units wait. This month was paid for, and the next one has the new number.
- **An end that comes sooner** begins at once, beside what is left of the old plan. So whoever used up 100 until July gets 100 a month from the day they pay.
- **An end that comes later** waits while a plan with as many units still runs, even if they are used up. Otherwise an end that moves with every question, such as 30 days from now, would give the units again and again. Ends that are less than a day apart count as the same. When somebody paid for a plan that has to wait, `give` what it brings until then.
- **`null`** gives nothing new and takes nothing away. Say it when your shop does not answer.
- **`since`** only says on which day a month begins. A date to come does not wait for it, so say `null` until a plan has begun.

**A plan begins with the first change, and not when somebody looks.** Looking writes nothing, so a plan that nobody spent from leaves no trace when `allow` says something else. That is the last row. Whoever paid until February 20 keeps their plan when `allow` says so until February 20, also after they have canceled.

**A date that is over gives nothing,** and not the free plan. So say what comes after a trial: `new Date() < trialEnd ? { units: 100, until: trialEnd } : monthly(20)`.

It is asked before the balance is locked, so a slow shop holds up only whoever asks. When it throws, so does the call, and nothing has changed. That is `charge` in a job, too. So answer `null` when your shop is down, unless you want to stop everything.

Work that `spend` or `stream` began is the exception. They ask again when they pay, and when that breaks, the work is paid all the same and nobody loses it.

## perk-server

[perk-server](https://github.com/priemskiyyy/perk) knows who has which plan, wherever they paid. Its limits are an allowance with one function between them:

<!-- examples/guide/src/allowCredits.ts -->

```ts
export const allowCredits = async (owner: Owner<"user">) =>
  match(await perk.for(owner).check("credits", { used: 0 }))
    .with({ access: "granted" }, ({ left }) => monthly(left))
    // Nothing new. What somebody has stays theirs.
    .with({ access: "denied" }, { access: "unknown" }, () => null)
    .exhaustive();
```

`used` is 0, because Purse counts what was used and Perk only has to say how much there is. Then `units: { credits: { allow: allowCredits } }`.

perk-server is a preview.

Next: [purchases](purchases.md).
