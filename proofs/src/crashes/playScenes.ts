import type { Duration, Name } from "@priemskiyyy/purse";
import { Purse } from "@priemskiyyy/purse";
import type { Books } from "src/crashes/Books";
import { GIFT, MINUTE, MOST, START, USED, WITHIN } from "src/crashes/prices";
import type { Scene } from "src/crashes/Scene";
import { Server } from "src/crashes/Server";
import type { Sight } from "src/crashes/Sight";

type Sleeper = { server: Server; answer: Promise<object> };

const isAsleep = async ({ asleep }: Server) => {
  await asleep;

  return null;
};

/** Lets it happen to one customer, with the real library. */
export const playScenes = async <Tx>(
  scenes: Scene[],
  { store, id, setTime }: Books<Tx>,
) => {
  const clock = { now: START };
  const runs = { r1: 0, r2: 0, r3: 0 };
  const sleepers: Sleeper[] = [];

  const connect = (server: Server | null) =>
    new Purse({
      owners: ["user"],
      units: { credits: {} },
      store: server?.connect(store) ?? store,
    }).for({ type: "user", id }).credits;

  const credits = connect(null);

  const send = async (
    { request, path, works }: Extract<Scene, { kind: "send" }>,
    server: Server,
  ): Promise<object> => {
    const mine = connect(server);
    const name: Name = `draft:${request}`;
    const within: Duration = `${WITHIN}m`;
    const options = { for: name, most: MOST, within };

    const work = async () => {
      runs[request] += 1;
      await server.reach("in the work");

      if (!works) {
        throw new Error("the model is down");
      }

      return { used: USED, value: null };
    };

    const doJob = async () => {
      const held = await mine.hold(options);

      if (held.status !== "held") {
        return held;
      }

      const { used } = await work();

      return mine.charge({ for: name, used });
    };

    const run = { spend: () => mine.spend(options, work), job: doJob };
    const start = run[path];

    try {
      return await start();
    } catch {
      return { status: "threw" };
    }
  };

  const play = async (scene: Scene) => {
    if (scene.kind === "pass") {
      clock.now += scene.minutes * MINUTE;
      await setTime(clock.now);

      return null;
    }

    if (scene.kind === "wake") {
      const [sleeper] = sleepers.splice(scene.which, 1);

      sleeper?.server.wake();

      return (await sleeper?.answer) ?? null;
    }

    const server = new Server(scene.stops);
    const answer = send(scene, server);
    const seen = await Promise.race([answer, isAsleep(server)]);

    if (seen === null) {
      sleepers.push({ server, answer });
    }

    return seen;
  };

  await setTime(clock.now);
  await credits.give(GIFT, { for: "gift:1", until: null });

  const sights: Sight[] = [];

  for (const scene of scenes) {
    const answer = await play(scene);
    const { left, held } = await credits.state();

    sights.push({ answer, left: Number(left), held, runs: { ...runs } });
  }

  return sights;
};
