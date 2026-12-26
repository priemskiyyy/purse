import * as purse from "src/index";
import * as testing from "src/testing";
import { describe, expect, it } from "vitest";

const listNames = (module: object) => Object.keys(module).toSorted();

describe("the entry points", () => {
  it("have exactly these names", () => {
    expect(listNames(purse)).toEqual([
      "Purse",
      "PurseError",
      "daily",
      "memory",
      "monthly",
      "weekly",
    ]);

    expect(listNames(testing)).toEqual([
      "attack",
      "createTestPurse",
      "stress",
      "testPurseStore",
    ]);
  });
});
