import type { PgPool } from "src/types/PgPool";
import { askPg } from "src/utils/internal/askPg";
import { createStore } from "src/utils/internal/createStore";
import { READ_COMMITTED } from "src/utils/internal/readCommitted";

type PgClient = {
  query: (
    text: string,
    values: (string | number | null)[],
  ) => Promise<{ rows: object[] }>;
  release: (error?: Error | boolean) => void;
};

type Listener = (target: object) => void;

/** The pools and connections that have a listener already, whatever the number of stores over them. */
const known = new WeakSet<object>();

const listen = (target: object, events: { [event: string]: Listener }) => {
  if (known.has(target)) {
    return;
  }

  if ("on" in target && typeof target.on === "function") {
    known.add(target);

    for (const [event, listener] of Object.entries(events)) {
      Reflect.apply(target.on, target, [event, listener]);
    }
  }
};

/** A connection that breaks is told to whoever has it, and else to its pool. Without a listener, Node would end the process. The next question fails or gets a new connection, so nothing is hidden. */
const listenToClient: Listener = (client) => {
  listen(client, { error: () => {} });
};

/** It tells of each new connection, so those that the app takes have a listener too. */
const listenToPool: Listener = (pool) => {
  listen(pool, { error: () => {}, connect: listenToClient });
};

/**
 * Keeps the books in PostgreSQL, with the pool of pg. A transaction is a client that has begun one.
 *
 * @example
 * ```ts
 * const store = pg({ pool: new Pool({ connectionString }) });
 * ```
 */
export const pg = <Client extends PgClient>({
  pool,
}: {
  pool: PgPool<Client>;
}) => {
  const connect = async () => {
    const client = await pool.connect();

    // It may be older than this store.
    listenToClient(client);

    return client;
  };

  listenToPool(pool);

  return createStore<Client>({
    query: (text, values, client) => askPg(client ?? pool, text, values),
    transaction: async (run) => {
      const client = await connect();

      try {
        await client.query(`begin isolation level ${READ_COMMITTED}`, []);

        const answer = await run(client);

        await client.query("commit", []);
        client.release();

        return answer;
      } catch (error) {
        // This closes the connection, and PostgreSQL rolls back. Whether the connection still works, nobody knows here.
        client.release(true);

        throw error;
      }
    },
  });
};
