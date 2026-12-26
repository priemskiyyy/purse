import { film } from "src/film.work";
import type { StudioWork } from "src/relay";
import type { Services } from "src/services";
import { webhooks } from "src/webhooks.work";

export const work = (services: Services): StudioWork => ({
  film: film(services),
  webhooks: webhooks(services),
});
