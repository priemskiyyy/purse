import { defineMiddleware } from "hono/handler";

/** Who asks, for everything behind it. */
export type Env = { Variables: { user: string } };

/** Stands for the session of your app. This one believes everybody, so it is good for an example and for nothing else. */
export const signIn = defineMiddleware<Env>(async (context, next) => {
  const user = context.req.header("x-user");

  if (user === undefined) {
    return context.json({ code: "SIGNED_OUT" }, 401);
  }

  context.set("user", user);

  return next();
});
