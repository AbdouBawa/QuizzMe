import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { createAutoAdvance } from "@/features/duel/question/auto-advance";

describe("createAutoAdvance (timer inside the Weiter button)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  test("advances by itself after the duration, exactly once", () => {
    const onDone = vi.fn();
    createAutoAdvance(3000, onDone);
    vi.advanceTimersByTime(2999);
    expect(onDone).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onDone).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(10_000);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  test("a click advances earlier and the timer does not fire again", () => {
    const onDone = vi.fn();
    const timer = createAutoAdvance(3000, onDone);
    vi.advanceTimersByTime(500);
    timer.skip();
    timer.skip();
    expect(onDone).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(5000);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  test("cancel (unmount) never advances", () => {
    const onDone = vi.fn();
    createAutoAdvance(3000, onDone).cancel();
    vi.advanceTimersByTime(5000);
    expect(onDone).not.toHaveBeenCalled();
  });
});
