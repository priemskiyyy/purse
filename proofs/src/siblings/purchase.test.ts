import { SECRET } from "src/siblings/createStudio";
import { openStudio } from "src/siblings/openStudio";
import { signEvent } from "src/siblings/signEvent.fixture";
import { expect, test } from "vitest";

/** What Stripe sends when a purchase is paid, signed as Stripe does. */
const tell = (event: string) =>
  new Request("https://studio.test/webhooks/stripe", {
    method: "POST",
    ...signEvent(SECRET, {
      id: event,
      type: "payment_intent.succeeded",
      object: { id: "pi_1", credits: 1_000 },
    }),
  });

test(
  "a purchase that is told three times, and once more as another event, is given once",
  { timeout: 30_000 },
  async () => {
    const { relay, worker, credits, purse, countDone, close } =
      await openStudio("purchase");

    worker.start({ atOnce: 4 });

    const answers = await Promise.all(
      ["evt_1", "evt_1", "evt_1", "evt_2"].map(async (event) => {
        const response = await relay.jobs.webhooks.stripe(tell(event));
        const answer: unknown = await response.json();

        return answer;
      }),
    );

    // Dock knows an event by its id.
    expect(answers).toHaveLength(4);
    expect(
      answers.filter((answer) => JSON.stringify(answer).includes("queued")),
    ).toHaveLength(2);

    await expect.poll(countDone, { timeout: 10_000 }).toBe(2);
    await worker.stop();

    // Purse knows a purchase by its name, whoever tells it.
    expect(await relay.jobs.webhooks.failed()).toEqual([]);
    expect(await credits.log()).toMatchObject([
      { kind: "give", for: "purchase:pi_1", units: 1_000 },
    ]);
    expect(await purse.check()).toEqual([]);

    await close();
  },
);
