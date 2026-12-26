export const together = async <Answer>(
  count: number,
  run: (index: number) => Promise<Answer>,
) => Promise.all(Array.from({ length: count }, (_, index) => run(index)));
