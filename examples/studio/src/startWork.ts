import { relay } from "src/relay";
import type { Services } from "src/services";
import { work } from "src/work";

/** Films and webhooks, until somebody stops it. */
export const startWork = (services: Services) => {
  const worker = relay.worker(work(services));

  worker.start();

  return worker;
};
