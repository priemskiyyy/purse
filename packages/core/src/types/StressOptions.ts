import type { Balance } from "src/types/Balance";
import type { Owner } from "src/types/Owner";

/**
 * Where `stress` runs, and how hard.
 *
 * @example
 * ```ts
 * const options: StressOptions<"user", "credits", never> = {
 *   purse,
 *   owner: "user",
 *   unit: "credits",
 *   times: 10_000,
 *   atOnce: 50,
 * };
 * ```
 */
export type StressOptions<Type extends string, Unit extends string, Tx> = {
  /** Your purse, with the store and the pool of your app, but on a database for tests. */
  purse: {
    for: (owner: Owner<Type>) => { [Name in Unit]: Balance<Tx> };
    forget: (owner: Owner<Type>) => Promise<void>;
  };
  /** What kind of customers it makes up. It forgets them at the end. */
  owner: NoInfer<Type>;
  unit: NoInfer<Unit>;
  /** How many requests. The default is 1,000. */
  times?: number;
  /** How many of them at the same time. The default is 10. */
  atOnce?: number;
  /** How many customers they come from. With one, all of them wait for the same balance. Never more than there are requests. The default is 10. */
  customers?: number;
  /** The same one does the same to the same requests. The default is 1. */
  seed?: number;
  /** What one piece of work costs, and so what `work` says that it used. The default is 5. Say it when your code has a fixed price. */
  cost?: number;
};
