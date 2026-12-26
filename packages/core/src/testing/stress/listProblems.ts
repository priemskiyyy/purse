/** Each message once, the most frequent first. */
export const listProblems = (messages: string[]) => {
  const counts = new Map<string, number>();

  for (const message of messages) {
    counts.set(message, (counts.get(message) ?? 0) + 1);
  }

  return [...counts]
    .map(([message, times]) => ({ message, times }))
    .toSorted((one, other) => other.times - one.times);
};
