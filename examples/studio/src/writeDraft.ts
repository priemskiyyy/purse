import type { Balance } from "@priemskiyyy/purse";
import type { Model } from "src/model";
import { match } from "ts-pattern";

type Needs = {
  credits: Balance;
  write: Model["write"];
};

/** `request` comes from the page. It is the same when the page asks again, so nobody pays twice for one draft. */
export const writeDraft = async (
  { credits, write }: Needs,
  { request, prompt }: { request: string; prompt: string },
) => {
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
};
