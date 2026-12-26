import type { Pool, PoolClient } from "pg";

/** A transaction as an app writes it with pg. */
export const runInPool = async (
  pool: Pool,
  run: (client: PoolClient) => Promise<void>,
) => {
  const client = await pool.connect();

  try {
    await client.query("begin");
    await run(client);
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");

    throw error;
  } finally {
    client.release();
  }
};
