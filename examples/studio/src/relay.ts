import { Relay } from "@priemskiyyy/relay";
import type { WorkOf } from "@priemskiyyy/relay";
import { postgres } from "@priemskiyyy/relay-postgres";
import { film } from "src/film.jobs";
import { sql } from "src/sql";
import { webhooks } from "src/webhooks";

export const relay = new Relay({
  store: postgres({ sql }),
  jobs: { film, webhooks },
});

export const { jobs } = relay;

export type StudioWork = WorkOf<typeof relay>;
