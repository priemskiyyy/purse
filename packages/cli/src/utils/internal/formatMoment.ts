/** `2027-01-10 12:00:00`, in UTC as everything here. */
export const formatMoment = (date: Date) =>
  date.toISOString().slice(0, 19).replace("T", " ");
