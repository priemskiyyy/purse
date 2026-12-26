import type { Balance } from "@priemskiyyy/purse";

type Needs = {
  credits: Balance;
  /** Says how many credits it used. */
  write: () => Promise<{ text: string; used: number }>;
  save: (text: string) => Promise<unknown>;
};

/** The price is known afterwards. The text is saved in the work, so whoever asks again finds it. */
export const writeStory = ({ credits, write, save }: Needs, id: string) =>
  credits.spend({ for: `story:${id}`, most: 20, within: "5s" }, async () => {
    const { text, used } = await write();

    await save(text);

    return { used, value: text };
  });
