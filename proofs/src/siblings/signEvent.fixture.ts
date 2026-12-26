import { createHmac } from "node:crypto";

/** An event as Stripe sends it. Whoever knows the secret can write one: https://docs.stripe.com/webhooks#verify-manually */
export const signEvent = (
  secret: string,
  { id, type, object }: { id: string; type: string; object: object },
) => {
  const time = Math.floor(Date.now() / 1_000);
  const body = JSON.stringify({ id, type, created: time, data: { object } });

  const signature = createHmac("sha256", secret)
    .update(`${time}.${body}`)
    .digest("hex");

  return { headers: { "stripe-signature": `t=${time},v1=${signature}` }, body };
};
