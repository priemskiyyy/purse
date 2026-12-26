/** Does all of them, and never more than so many at the same time. */
export const runAtOnce = async <Item>(
  items: Item[],
  atOnce: number,
  run: (item: Item) => Promise<unknown>,
) => {
  const line = items.values();

  const serve = async () => {
    for (const item of line) {
      await run(item);
    }
  };

  await Promise.all(Array.from({ length: atOnce }, serve));
};
