import { once } from "node:events";
import type { FilmPoint } from "src/siblings/FilmPoint";
import { openStudio } from "src/siblings/openStudio";
import { startServer } from "src/siblings/startServer";
import { describe, it } from "vitest";

type Death = {
  point: FilmPoint;
  name: string;
  /** What stays aside for a server that is gone. */
  held: number;
  /** How often the camera worked in the end. */
  rendered: number;
};

const DEATHS: Death[] = [
  { point: "before the hold", name: "film_a", held: 0, rendered: 1 },
  { point: "after the hold", name: "film_b", held: 10, rendered: 1 },
  { point: "after the work", name: "film_c", held: 10, rendered: 2 },
  { point: "before the charge", name: "film_d", held: 10, rendered: 2 },
  { point: "after the charge", name: "film_e", held: 10, rendered: 2 },
  { point: "after finish", name: "film_f", held: 0, rendered: 1 },
];

describe("a server that makes a film is killed", () => {
  it.concurrent.for(DEATHS)(
    "$point",
    { timeout: 60_000 },
    async ({ point, name, held, rendered }, { expect }) => {
      const { url, count, credits, relay, worker, purse, close } =
        await openStudio(name);

      await credits.give(20, { for: "gift:1", until: null });
      await relay.jobs.film({ id: "1" }, { tx: "none" });

      const server = startServer(url, point);

      await once(server, "exit");
      expect(server.signalCode).toBe("SIGKILL");
      expect((await credits.state()).held).toBe(held);

      // Another server takes over, as soon as the time of the first one is up.
      worker.start({ atOnce: 1 });

      await expect
        .poll(() => count("saved"), { timeout: 30_000, interval: 50 })
        .toBe(1);

      await worker.stop();

      const log = await credits.log();

      expect(await credits.state()).toMatchObject({ left: 16, held: 0 });
      expect(log.filter(({ kind }) => kind === "charge")).toHaveLength(1);
      expect(await count("saved")).toBe(1);
      expect(await count("rendered")).toBe(rendered);
      expect(await purse.check()).toEqual([]);

      await close();
    },
  );
});
