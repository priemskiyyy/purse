import { createTestPurse } from "src/testing/createTestPurse";
import { createSend } from "src/testing/stress/createSend";
import { expect, it, onTestFinished, vi } from "vitest";

it("says how long a request waited, without the time of its work", async () => {
  vi.useFakeTimers();
  onTestFinished(() => {
    vi.useRealTimers();
  });

  const { credits } = createTestPurse({
    options: { owners: ["user"], units: { credits: {} } },
  }).customer("ada");

  const { send, waits } = createSend(async ({ work }) => {
    vi.advanceTimersByTime(40);

    const working = work();

    vi.advanceTimersByTime(7);
    await working;
  }, 5);

  // The clock does not stand at zero when a request begins.
  vi.advanceTimersByTime(1_000);
  await send(
    { credits, isRich: true, runs: new Map() },
    { request: "r1", isBroken: false },
  );

  expect(waits).toEqual([40]);
});
