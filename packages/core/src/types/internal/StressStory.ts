/** What happens to one request. */
export type StressStory = {
  request: string;
  /** Whose it is, by number. */
  customer: number;
  trouble: "none" | "double click" | "sent again" | "broken work";
};
