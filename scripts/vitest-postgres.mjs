import { startPostgres } from "./startPostgres.mjs";

/** The tests of the store get a PostgreSQL: yours in DATABASE_URL, or a new one. */
export const setup = async () => {
  if ((process.env.DATABASE_URL ?? "") !== "") {
    return () => {};
  }

  const { url, stop } = await startPostgres();
  const state = { isOver: false };

  const end = () => {
    if (!state.isOver) {
      state.isOver = true;
      stop();
    }
  };

  process.env.DATABASE_URL = url;

  // Whoever ends Vitest in the middle does not wait for what is below, and the server would run on.
  process.once("exit", end);

  for (const signal of ["SIGTERM", "SIGHUP"]) {
    process.once(signal, () => {
      end();
      process.kill(process.pid, signal);
    });
  }

  return () => {
    delete process.env.DATABASE_URL;
    end();
  };
};
