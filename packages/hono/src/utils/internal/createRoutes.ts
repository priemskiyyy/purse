import type { Balance, Duration, Owner } from "@priemskiyyy/purse";
import { PurseError } from "@priemskiyyy/purse";
import { Hono } from "hono";
import type { Context, Env } from "hono";
import type { LoosePurse } from "src/types/internal/LoosePurse";
import type { RouteError } from "src/types/RouteError";
import { showAll } from "src/utils/internal/showAll";
import { write } from "src/utils/internal/write";

/** An old answer would show credits that are gone. */
const FRESH = { "cache-control": "no-store" };

/** Up to 999 days. */
const isDays = (text: string): text is Duration => /^[1-9]\d{0,2}d$/.test(text);

export const createRoutes = <Unit extends string, TEnv extends Env>({
  purse,
  owner,
}: {
  purse: LoosePurse<Unit>;
  owner: (context: Context<TEnv>) => Owner | Promise<Owner>;
}) => {
  const tell = async <Value extends object>(
    context: Context<TEnv>,
    unit: string,
    ask: (balance: Balance) => Promise<Value>,
  ) => {
    const balances: { [name: string]: Balance } = purse.for(
      await owner(context),
    );

    // A unit that has the name of something else, such as `constructor`, is not there either.
    const balance = new Map(Object.entries(balances)).get(unit);

    if (balance === undefined) {
      const unknown = { code: "UNKNOWN_UNIT", unit } satisfies RouteError;

      return context.json(unknown, 404);
    }

    try {
      return context.json(write(await ask(balance)), 200, FRESH);
    } catch (error) {
      if (error instanceof PurseError && error.code === "INVALID_INPUT") {
        const { message } = error;
        const invalid = { code: "INVALID_INPUT", message } satisfies RouteError;

        return context.json(invalid, 400);
      }

      throw error;
    }
  };

  return new Hono<TEnv>()
    .get("/", async (context) => {
      const all = await showAll(purse.for(await owner(context)));

      return context.json(write(all), 200, FRESH);
    })
    .get("/:unit/log", (context) => {
      const { before } = context.req.query();

      return tell(context, context.req.param("unit"), (balance) =>
        balance.log(before === undefined ? {} : { before }),
      );
    })
    .get("/:unit/used", (context) => {
      const { last = "30d" } = context.req.query();

      return tell(context, context.req.param("unit"), async (balance) => {
        if (!isDays(last)) {
          throw new PurseError({
            code: "INVALID_INPUT",
            message: `Purse: "${last}" is no number of days, such as 30d.`,
          });
        }

        return balance.used({ last });
      });
    });
};
