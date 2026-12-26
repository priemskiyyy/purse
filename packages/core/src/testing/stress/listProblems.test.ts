import { listProblems } from "src/testing/stress/listProblems";
import { expect, it } from "vitest";

it("says each message once, and the most frequent first", () => {
  expect(listProblems(["a", "b", "c", "b", "b", "c"])).toEqual([
    { message: "b", times: 3 },
    { message: "c", times: 2 },
    { message: "a", times: 1 },
  ]);
});
