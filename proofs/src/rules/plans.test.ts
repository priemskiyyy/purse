import { PLANS } from "src/rules/commands";
import { prove } from "src/rules/prove";
import { describe, expect, it } from "vitest";

const DEPTH = 5;
const LIVES = 100_000;

describe("plans, caps and slow servers", () => {
  it("goes the way that the simple model says, in every order and in long lives", () => {
    expect(prove(PLANS, { depth: DEPTH, lives: LIVES })).toEqual({
      orders: PLANS.length ** DEPTH,
      lives: LIVES,
    });
  }, 300_000);
});
