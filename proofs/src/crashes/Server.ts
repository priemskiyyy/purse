import type { Store } from "@priemskiyyy/purse";
import type { CrashPoint } from "src/crashes/CrashPoint";

/** One server, which stops at one point, and goes on when somebody wakes it. */
export class Server {
  #stops;
  #asleep = Promise.withResolvers<null>();
  #awake = Promise.withResolvers<null>();

  constructor(stops: CrashPoint | null) {
    this.#stops = stops;
  }

  /** Comes back when the server has stopped. */
  asleep = this.#asleep.promise;

  wake = () => {
    this.#awake.resolve(null);
  };

  reach = async (point: CrashPoint) => {
    if (point === this.#stops) {
      this.#asleep.resolve(null);
      await this.#awake.promise;
    }
  };

  /** The same books as everybody, seen from this server: the first change is the hold, and the next one ends it. */
  connect = <Tx>(store: Store<Tx>): Store<Tx> => {
    let changes = 0;

    return {
      ...store,
      change: async (place, need, run, tx) => {
        changes += 1;

        const name = changes === 1 ? "hold" : "end";

        await this.reach(`before the ${name}`);

        const answer = await store.change(place, need, run, tx);

        await this.reach(`after the ${name}`);

        return answer;
      },
    };
  };
}
