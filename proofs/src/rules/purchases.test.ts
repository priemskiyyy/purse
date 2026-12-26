import { PURCHASES } from "src/rules/commands";
import { prove } from "src/rules/prove";
import { describe, expect, it } from "vitest";

const DEPTH = 5;
const LIVES = 100_000;

describe("purchases and work", () => {
  it("goes the way that the simple model says, in every order and in long lives", () => {
    expect(prove(PURCHASES, { depth: DEPTH, lives: LIVES })).toEqual({
      orders: PURCHASES.length ** DEPTH,
      lives: LIVES,
    });
  }, 300_000);
});
