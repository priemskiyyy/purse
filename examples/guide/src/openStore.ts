import { memory } from "@priemskiyyy/purse";

/** Stands for a store of your own, on an empty database. */
export const openStore = async () => {
  const clock = { time: Date.UTC(2027, 0, 10, 12) };

  return { clock, store: memory({ now: () => clock.time }) };
};
