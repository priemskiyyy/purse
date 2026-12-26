# @priemskiyyy/purse

Credits for apps with costs, for TypeScript: given, held, charged and paid back, and never spent twice.

**Not released yet.**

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

`draft:42` is paid once, however often somebody clicks, a page asks again, or a job is tried again. Work that throws costs nothing. Two requests at once never spend the same units, and a server that dies keeps none of them.

No runtime dependencies, ESM only. The books are in your own PostgreSQL, with [`@priemskiyyy/purse-postgres`](https://github.com/priemskiyyy/purse/blob/main/packages/postgres/README.md).

`@priemskiyyy/purse/testing` has `createTestPurse` for your tests, `attack`, which does to your code what customers, networks and servers will do to it, and `stress`, which does it with many customers at once on your own database.

[The docs](https://github.com/priemskiyyy/purse/blob/main/README.md) begin with [getting started](https://github.com/priemskiyyy/purse/blob/main/docs/getting-started.md). For agents, `agent/SKILL.md` is in the package.

## License

MIT
