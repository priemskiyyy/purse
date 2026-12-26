import { monthly } from "@priemskiyyy/purse";
import { createTestPurse } from "@priemskiyyy/purse/testing";
import type { Config } from "src/types/Config";
import { config } from "src/utils/config";
import { runCli } from "src/utils/runCli";

/** A shop, and what somebody sees who types a command there. */
export const openShop = () => {
  const { purse, customer, advance, now } = createTestPurse({
    options: {
      owners: ["user", "team"],
      units: { credits: { allow: monthly(20) }, exports: {} },
    },
  });

  let closed = 0;

  const shop = config({
    purse,
    close: () => {
      closed += 1;
    },
  });

  /** Types `purse ...`, and says what is on the screen. */
  const typeWith = async (mine: unknown, args: string[]) => {
    const lines: string[] = [];

    const write = (line: string) => {
      lines.push(line);
    };

    const code = await runCli(args, {
      say: write,
      complain: write,
      load: async () => ({ default: mine }),
    });

    return [...lines, `ends with ${code}`];
  };

  return {
    purse,
    customer,
    advance,
    now,
    typeWith,
    type: (line: string) => typeWith(shop, line.split(" ")),
    /** The same with parts of the config replaced. */
    typeAt: (parts: Partial<Config>, line: string) =>
      typeWith({ ...shop, ...parts }, line.split(" ")),
    countClosed: () => closed,
  };
};
