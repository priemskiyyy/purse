import type { CrashPoint } from "src/crashes/CrashPoint";
import { WITHIN } from "src/crashes/prices";
import type { Scene } from "src/crashes/Scene";

const POINTS: (CrashPoint | null)[] = [
  null,
  "before the hold",
  "after the hold",
  "in the work",
  "before the end",
  "after the end",
];

const PATHS: ("spend" | "job")[] = ["spend", "job"];

/** Every way in which one server can live and die. */
const SENDS = PATHS.flatMap((path) =>
  [true, false].flatMap((works) =>
    POINTS.map((stops): Scene => ({
      kind: "send",
      request: "r1",
      path,
      works,
      stops,
    })),
  ),
);

const NEXT: Scene[] = [
  ...SENDS,
  {
    kind: "send",
    request: "r2",
    path: "spend",
    works: true,
    stops: null,
  },
  { kind: "wake", which: 0 },
  { kind: "wake", which: 1 },
  { kind: "pass", minutes: WITHIN },
];

/** Every story of this length that begins with a server that stops somewhere. */
export const listScenes = (length: number): Scene[][] => {
  const grow = (stories: Scene[][], more: number): Scene[][] => {
    if (more === 0) {
      return stories;
    }

    return grow(
      stories.flatMap((story) => NEXT.map((scene) => [...story, scene])),
      more - 1,
    );
  };

  return grow(
    SENDS.map((scene) => [scene]),
    length - 1,
  );
};
