# @priemskiyyy/purse-effect

Credits in Effect: every reason why work did not run is an error with a tag. It belongs to [Purse](https://github.com/priemskiyyy/purse).

<!-- examples/studio/src/paintPicture.ts -->

```ts
const { credits } = effect({
  purse: books,
  owner: Effect.map(CurrentUser, ({ id }) => ({ type: "user", id })),
});

return Effect.fn("paintPicture")(function* (id: string, prompt: string) {
  const { paint } = yield* Painter;

  const { value } = yield* credits.spend(
    { for: `picture:${id}`, most: 20 },
    paint(prompt),
  );

  return value;
});
```

| Error            | When                                                           |
| ---------------- | -------------------------------------------------------------- |
| `NotEnough`      | too little is left. It says `left` and `missing`               |
| `AlreadyRunning` | a double click. The first one is at work, `until` then at most |
| `AlreadyDone`    | this very request was paid before, and `used` that much        |
| `CapReached`     | a member of a team may not spend more now. Only with a `cap`   |

`attack` takes the service as everything else. It brings the books, and your units say what there is:

<!-- examples/studio/src/paintPicture.test.ts -->

```ts
const paintPicture = createPaintPicture({
  options: { units },
  for: () => ({ credits }),
});
```

- **Work that fails, dies or is interrupted costs nothing,** and may be tried again. Its own errors stay as they are. What holds, charges and gives back cannot be interrupted.
- **`credits.stream(options, (cost) => Stream)`** costs what was made until it ended, broke, or nobody wanted the rest.
- **`credits.ask((mine) => mine.left())`** is everything else that a balance can do.
- `owner` is an Effect and no function. It may need services of yours, and then `spend` needs them, too. When it is written with `Effect.succeed` or `Effect.gen`, TypeScript forgets that `"user"` is not any text. Write `satisfies Owner<"user">` behind the object in it.
- A database that fails is a defect, and no reason.
- To save a charge together with your rows, [give Purse the SQL client of Effect](https://github.com/priemskiyyy/purse/blob/main/docs/another-client.md).

The oldest Effect that is tested is 4.0.0.

**Not released yet.**

## License

MIT
