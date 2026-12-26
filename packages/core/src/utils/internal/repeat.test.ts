import { repeat } from "src/utils/internal/repeat";
import { PurseError } from "src/utils/PurseError";
import { describe, expect, it, onTestFinished, vi } from "vitest";

const refuse = (error: Error) =>
  vi.fn<() => Promise<string>>().mockRejectedValue(error);

describe("repeat", () => {
  it("asks again when an answer was lost", async () => {
    const run = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error("the connection was cut"))
      .mockResolvedValueOnce("paid");

    expect(await repeat(run)).toBe("paid");
    expect(run).toHaveBeenCalledTimes(2);
  });

  it("waits a moment, so that the connection can come back", async () => {
    vi.useFakeTimers();
    onTestFinished(() => {
      vi.useRealTimers();
    });

    const run = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error("the connection was cut"))
      .mockResolvedValueOnce("paid");

    const answer = repeat(run);

    await vi.advanceTimersByTimeAsync(19);
    expect(run).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(await answer).toBe("paid");
  });

  it("tells the error when the store stays away", async () => {
    const lost = new Error("the connection was cut");
    const run = refuse(lost);

    await expect(repeat(run)).rejects.toBe(lost);
    expect(run).toHaveBeenCalledTimes(3);
  });

  it("does not ask again when the call itself is wrong", async () => {
    const wrong = new PurseError({
      code: "INVALID_INPUT",
      message: "Purse: half a credit",
    });

    const run = refuse(wrong);

    await expect(repeat(run)).rejects.toBe(wrong);
    expect(run).toHaveBeenCalledTimes(1);
  });
});
