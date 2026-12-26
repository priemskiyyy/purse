import { setTimeout as sleep } from "node:timers/promises";
import { sql } from "src/sql";

/** Stands for what costs you money. It writes down when it began and when it was done, and breaks when it is told to. */
export const runModel = async (
  { owner, name }: { owner: string; name: string },
  { takes, breaks }: { takes: number; breaks: boolean },
) => {
  const [run] = await sql<{ id: string }[]>`
    insert into runs (owner, name) values (${owner}, ${name}) returning id`;

  await sleep(takes);

  if (breaks) {
    throw new Error("the model is down");
  }

  await sql`update runs set has_ended = true where id = ${run?.id ?? null}`;
};
