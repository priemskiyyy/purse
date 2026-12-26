import type { Owner } from "@priemskiyyy/purse";
import { PurseError } from "@priemskiyyy/purse";
import type { Context, Env, Next } from "hono";
import { HTTPException } from "hono/http-exception";
import type { LoosePurse } from "src/types/internal/LoosePurse";
import type { Price } from "src/types/Price";
import { keepAlive } from "src/utils/internal/keepAlive";
import { refuse } from "src/utils/internal/refuse";

/** Tells `spend` that the route failed. The route has answered already, so nobody else hears of it. */
class BrokenRoute extends Error {}

const readCost = <TEnv extends Env>(
  cost: Price<TEnv>["cost"],
  context: Context<TEnv>,
) => {
  if (typeof cost === "number") {
    return cost;
  }

  return cost(context);
};

export const createSpend =
  <TEnv extends Env>({
    purse,
    owner,
  }: {
    purse: LoosePurse;
    owner: (context: Context<TEnv>) => Owner | Promise<Owner>;
  }) =>
  (unit: string, { cost, for: getName, within, cap }: Price<TEnv>) =>
  async (context: Context<TEnv>, next: Next) => {
    // Hono sends HEAD to the route of GET. It gets no body, so nobody pays for it, and nothing is made.
    if (context.req.method === "HEAD") {
      return context.body(null);
    }

    const { [unit]: balance } = purse.for(await owner(context));

    if (balance === undefined) {
      throw new Error(`Purse: there is no unit "${unit}".`);
    }

    const options = {
      for: await getName(context),
      cost: await readCost(cost, context),
      ...(within !== undefined && { within }),
      ...(cap !== undefined && { cap: await cap(context) }),
    };

    const run = async () => {
      await next();

      if (context.error !== undefined || context.res.status >= 400) {
        throw new BrokenRoute();
      }
    };

    try {
      const spending = balance.spend(options, run);

      keepAlive(context, spending);

      const answer = await spending;

      if (answer.status === "done") {
        return;
      }

      return refuse(context, unit, answer);
    } catch (error) {
      if (error instanceof PurseError && error.code === "INVALID_NAME") {
        // The name is made of what the request brought, such as an id in the address.
        throw new HTTPException(400, { message: error.message, cause: error });
      }

      if (!(error instanceof BrokenRoute)) {
        throw error;
      }
    }
  };
