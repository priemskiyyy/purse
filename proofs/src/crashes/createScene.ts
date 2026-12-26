import { gen } from "@anomaly/tear/pbt";
import type { Scene } from "src/crashes/Scene";

const send = gen
  .record({
    request: gen.constantFrom("r1", "r2", "r3"),
    path: gen.constantFrom("spend", "job"),
    works: gen.bool(),
    stops: gen.constantFrom(
      null,
      "before the hold",
      "after the hold",
      "in the work",
      "before the end",
      "after the end",
    ),
  })
  .map((one): Scene => ({ kind: "send", ...one }));

const wake = gen
  .int({ min: 0, max: 3 })
  .map((which): Scene => ({ kind: "wake", which }));

/** Often exactly as long as a hold. */
const pass = gen
  .constantFrom(1, 5, 9, 10, 11)
  .map((minutes): Scene => ({ kind: "pass", minutes }));

/** Anything that can happen to a customer, and to the servers that work for them. */
export const scene = gen.frequency<Scene>([
  [5, send],
  [3, wake],
  [2, pass],
]);
