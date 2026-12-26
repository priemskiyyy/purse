import type { StudioWork } from "src/relay";
import type { Services } from "src/services";

export const webhooks = ({
  balanceOf,
  stripe,
}: Services): StudioWork["webhooks"] => ({
  stripe: {
    // Whoever paid gets what they bought, also when Stripe never told of it.
    missed: (asked) => stripe.listEvents(asked),
    "payment_intent.succeeded": async ({ id, metadata }, { finish }) => {
      const { credits } = balanceOf(metadata.user);

      await finish((tx) =>
        credits.give(metadata.credits, {
          for: `purchase:${id}`,
          until: null,
          tx,
        }),
      );
    },
    "charge.refunded": async (
      { payment_intent: id, refunded, metadata },
      { finish },
    ) => {
      if (!refunded) {
        return;
      }

      const { credits } = balanceOf(metadata.user);

      await finish(async (tx) => {
        const { status } = await credits.take({ for: `purchase:${id}`, tx });

        // Webhooks come in any order. This one is tried again, and by then the purchase is there.
        if (status === "unknown") {
          throw new Error(`the purchase ${id} was not told yet`);
        }
      });
    },
  },
});
