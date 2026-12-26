import { expectSoon } from "src/testing/expectSoon";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

it("says what may be wrong when nothing happens", async () => {
  const waiting = expect(
    expectSoon(new Promise(() => {}), "Is `tx` ignored?"),
  ).rejects.toThrow("Nothing happened for 4 s. Is `tx` ignored?");

  await vi.advanceTimersByTimeAsync(4_000);
  await waiting;
});

it("tells what broke, and leaves no timer behind", async () => {
  await expectSoon(Promise.resolve(1), "");
  await expect(expectSoon(Promise.reject(new Error("no")), "")).rejects.toThrow(
    "no",
  );

  expect(vi.getTimerCount()).toBe(0);
});
