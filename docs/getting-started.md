# Getting started

Purse needs Node 22.18 or newer, and PostgreSQL 15 or newer. [The store](../packages/postgres/README.md#your-client) works with six clients, and says what to do [when connections break](../packages/postgres/README.md#when-connections-break).

```sh
npm install @priemskiyyy/purse @priemskiyyy/purse-postgres
```

## The tables

The books are in four tables: `purse_accounts`, `purse_grants`, `purse_holds` and `purse_log`. `schema` of `@priemskiyyy/purse-postgres` is their SQL. Run it once, as a migration of yours. The studio puts it beside its own table, and beside the ones of [Relay](https://github.com/priemskiyyy/relay):

<!-- examples/studio/src/schema.ts -->

```ts
import { schema as purse } from "@priemskiyyy/purse-postgres";
import { schema as relay } from "@priemskiyyy/relay-postgres";

/** The tables of the studio, beside the ones of Purse and of Relay. */
export const schema = `
create table films (id text primary key, owner text not null, url text);

${purse}
${relay}
`;
```

## A purse

<!-- examples/studio/src/purse.ts -->

```ts
import { Purse } from "@priemskiyyy/purse";
import { postgres } from "@priemskiyyy/purse-postgres";
import { sql } from "src/sql";
import { units } from "src/units";

export const purse = new Purse({
  owners: ["user"],
  units,
  store: postgres({ sql }),
});
```

- `owners` are the kinds of customers that have a balance. `["user", "team"]` when teams pay, too.
- `units` are what you count. Each of them is a balance of its own.
- `sql` is the client of [postgres.js](https://github.com/porsager/postgres) here. [Others](../packages/postgres/README.md#your-client) work the same way.

<!-- examples/studio/src/units.ts -->

```ts
/** What is counted, and what everybody gets for nothing. */
export const units = {
  credits: { allow: monthly(50), low: 10 },
  exports: { allow: daily(3) },
};
```

`allow` is [what a plan gives](plans.md), and may be left out. The charge that gets to `low` says `warning: "low"`, and the one that gets to 0 says `warning: "empty"`. Each of them comes once, so that is the moment for a letter. A charge that goes from 50 to 0 says only `"empty"`.

A balance takes whole numbers. When something costs a fraction, count in smaller units: a hundredth of a cent, or a token.

## The first work

`purse.for({ type: "user", id })` has a balance for each unit. Take the id from your session, and never from what the page sent.

<!-- examples/studio/src/writeDraft.ts -->

```ts
const draft = await credits.spend(
  { for: `draft:${request}`, most: 50 },
  async () => {
    const { text, credits: used } = await write(prompt);

    return { used, value: text };
  },
);
```

`credits` is a `Balance`. A function that takes one can be given [the books of a test](testing.md):

<!-- examples/studio/src/writeDraft.ts -->

```ts
type Needs = {
  credits: Balance;
  write: Model["write"];
};
```

`request` is an id that the page makes before it asks, and keeps when it asks again. So a double click, a retry and a lost answer are all the same request, and are paid once. [More about names](work.md#names).

<!-- examples/studio/src/writeDraft.ts -->

```ts
return match(draft)
  .with({ status: "done" }, ({ value, left }) => `${value} (${left} left)`)
  .with({ status: "short" }, ({ missing }) => `${missing} credits missing`)
  .with({ status: "running" }, () => "one moment, it is being written")
  .with({ status: "already" }, () => "this draft was written before")
  .exhaustive();
```

`match` is [ts-pattern](https://github.com/gvergnaud/ts-pattern). A `switch` that your compiler checks does the same.

**Purse does not keep what the work made.** A request that is sent again hears `"already"` and nothing more. So save the draft in the work, under the same id, and show it from there.

## A purchase

<!-- examples/guide/src/books.test.ts -->

```ts
await credits.give(1_000, { for: "purchase:pi_1", until: null });
```

`pi_1` is the id of the payment at the shop. The shop may tell you as often as it wants, and it is given once. [More about purchases](purchases.md).

Next: [work](work.md).
