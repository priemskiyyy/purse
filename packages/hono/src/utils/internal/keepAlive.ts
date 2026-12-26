import type { Context, Env } from "hono";

const findExecution = <TEnv extends Env>(context: Context<TEnv>) => {
  try {
    return context.executionCtx;
  } catch {
    // Hono throws where there is none, as on Node.
    return null;
  }
};

/** Cloudflare may stop a request whose visitor has left, and then nobody charges and nobody gives back. So it is asked to wait. A failure is no news for it, because whoever waits for the answer hears of it. */
export const keepAlive = <TEnv extends Env>(
  context: Context<TEnv>,
  work: Promise<unknown>,
) => {
  findExecution(context)?.waitUntil(Promise.allSettled([work]));
};
