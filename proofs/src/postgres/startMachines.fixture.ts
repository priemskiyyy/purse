import { spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { Purse } from "@priemskiyyy/purse";
import { pg } from "@priemskiyyy/purse-postgres/pg";
import { Pool } from "pg";
import { createDatabase } from "src/testing/createDatabase.fixture";

const FILE = fileURLToPath(new URL("machine.worker.ts", import.meta.url));

/** Opens a database, and starts servers on it that all want to do the same work. */
export const startMachines = async ({
  name,
  units,
  pieces,
  seconds,
}: {
  name: string;
  units: number;
  pieces: number;
  /** How long a hold lasts. On a busy machine work can take longer than a second, and then somebody else gets its units. */
  seconds: number;
}) => {
  const url = await createDatabase(name);
  const pool = new Pool({ connectionString: url, max: 2 });
  const machines = new Set<ChildProcess>();

  const purse = new Purse({
    owners: ["user"],
    units: { credits: {} },
    store: pg({ pool }),
  });

  const { credits } = purse.for({ type: "user", id: "ada" });

  await pool.query("create table written (text text not null)");
  await credits.give(units, { for: "gift:a", until: null });

  const start = () => {
    const machine = spawn(process.execPath, [FILE], {
      stdio: ["ignore", "ignore", "inherit"],
      env: {
        ...process.env,
        DATABASE_URL: url,
        PIECES: `${pieces}`,
        SECONDS: `${seconds}`,
      },
    });

    machines.add(machine);
    machine.on("exit", () => machines.delete(machine));
  };

  return {
    purse,
    credits,
    start,
    /** Without a goodbye. Whatever it was doing, nobody finishes. */
    kill: () => {
      const [machine] = [...machines].toSorted(() => Math.random() - 0.5);

      machine?.kill("SIGKILL");

      return machine !== undefined;
    },
    waitForAll: () =>
      Promise.all(
        Array.from(machines, async (machine) => once(machine, "exit")),
      ),
    countWritten: async () => {
      const { rows } = await pool.query<{ all: number; different: number }>(
        `select count(*)::int as all, count(distinct text)::int as different
        from written`,
      );

      return rows[0] ?? { all: 0, different: 0 };
    },
    close: () => pool.end(),
  };
};
