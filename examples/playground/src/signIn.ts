import { defineMiddleware } from "hono/handler";

export type Env = { Variables: { user: string } };

/** Believes everybody, because nobody has anything to lose here. */
export const signIn = defineMiddleware<Env>(async (context, next) => {
  const user = context.req.header("x-user");

  if (user === undefined) {
    return context.json({ code: "SIGNED_OUT" }, 401);
  }

  context.set("user", user);

  return next();
});
