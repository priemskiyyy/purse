/** At most so much for this many of a hundred. */
export const percentile = (sorted: number[], share: number) => {
  const place = Math.ceil((sorted.length * share) / 100) - 1;
  const value = sorted[place] ?? 0;

  return Math.round(value * 10) / 10;
};
