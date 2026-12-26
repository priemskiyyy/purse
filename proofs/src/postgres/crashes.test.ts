import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/vitest";
import { postgres } from "@priemskiyyy/purse-postgres";
import postgresjs from "postgres";
import { compareStory } from "src/crashes/compareStory";
import { scene } from "src/crashes/createScene";
import { listScenes } from "src/crashes/listScenes";
import type { Scene } from "src/crashes/Scene";
import { FROZEN_CLOCK } from "src/postgres/frozenClock.fixture";
import { createDatabase } from "src/testing/createDatabase.fixture";
import { afterAll, expect, test } from "vitest";

const sql = postgresjs(await createDatabase("crashes"), {
  max: 4,
  onnotice: () => {},
});

await sql.unsafe(FROZEN_CLOCK);

const store = postgres({ sql });
const told = { stories: 0 };

/** Each story has a customer of its own, so nobody has to clean up between two of them. */
const compare = async (scenes: Scene[]) => {
  told.stories += 1;

  await compareStory(scenes, {
    store,
    id: `ada-${told.stories}`,
    setTime: async (now) => {
      await sql`update clock.frozen set time = ${now}`;
    },
  });
};

afterAll(async () => {
  await sql.end();
});

test(
  "a server may stop anywhere between hold, work and charge, in a database too",
  { timeout: 120_000 },
  async () => {
    for (const story of listScenes(2)) {
      await compare(story);
    }

    expect(await store.audit()).toEqual([]);
  },
);

propTest(
  "whatever servers do, a database says what the story says",
  {
    profile: "nightly",
    timeout: 120_000,
    maxRuns: 200,
    slowCaseMs: null,
  },
  property(gen.array(scene, { maxLength: 40 }), compare),
);
