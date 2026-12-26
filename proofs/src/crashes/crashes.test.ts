import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/vitest";
import { memory } from "@priemskiyyy/purse";
import { compareStory } from "src/crashes/compareStory";
import { scene } from "src/crashes/createScene";
import { listScenes } from "src/crashes/listScenes";
import type { Scene } from "src/crashes/Scene";
import { expect, test } from "vitest";

const compare = async (scenes: Scene[]) => {
  const clock = { now: 0 };
  const store = memory({ now: () => clock.now });

  await compareStory(scenes, {
    store,
    id: "ada",
    setTime: async (now) => {
      clock.now = now;
    },
  });

  expect(await store.audit()).toEqual([]);
};

test(
  "a server may stop anywhere between hold, work and charge",
  { timeout: 120_000 },
  async ({ annotate }) => {
    const stories = listScenes(3);

    for (const story of stories) {
      await compare(story);
    }

    await annotate(`${stories.length} stories`);
  },
);

propTest(
  "whatever servers do, nobody pays twice, and nothing stays aside",
  {
    // Without a budget of 30 seconds, which a slow machine would not keep.
    profile: "nightly",
    timeout: 120_000,
    maxRuns: 3_000,
    slowCaseMs: null,
  },
  property(
    gen.array(scene, { maxLength: 40 }),
    async (scenes: Scene[], context) => {
      for (const one of scenes) {
        context.collect(one.kind);
      }

      await compare(scenes);
    },
  ),
);
