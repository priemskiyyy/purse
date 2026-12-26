/** The same day so many months later. The 31st is the last day of a month that has none. */
export const addMonths = (since: Date, count: number) => {
  const year = since.getUTCFullYear();
  const month = since.getUTCMonth() + count;
  const midnight = Date.UTC(year, month, 1);
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const day = Math.min(since.getUTCDate(), days);

  const time =
    since.getTime() - Date.UTC(year, since.getUTCMonth(), since.getUTCDate());

  return new Date(midnight).setUTCDate(day) + time;
};
