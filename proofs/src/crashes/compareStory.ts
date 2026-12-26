import { isDeepStrictEqual } from "node:util";
import type { Books } from "src/crashes/Books";
import { playScenes } from "src/crashes/playScenes";
import type { Scene } from "src/crashes/Scene";
import { tellScenes } from "src/crashes/tellScenes";
import { expect } from "vitest";

/** What the library did has to be what the story says, after every scene. */
export const compareStory = async <Tx>(scenes: Scene[], books: Books<Tx>) => {
  const sights = await playScenes(scenes, books);
  const told = tellScenes(scenes);

  // The matcher of Vitest is slow, and says more. So it speaks only when there is something to say.
  if (!isDeepStrictEqual(sights, told)) {
    expect(sights, JSON.stringify(scenes, null, 1)).toEqual(told);
  }
};
