export interface Timers {
  setTimeout(callback: () => void, ms: number): ReturnType<typeof setTimeout>;
  clearTimeout(id: ReturnType<typeof setTimeout>): void;
}

export interface AutoAdvance {
  /** Advance now (button click); the timer will not fire again. */
  skip(): void;
  /** Stop without advancing (unmount). */
  cancel(): void;
}

const defaultTimers: Timers = {
  setTimeout: (callback, ms) => setTimeout(callback, ms),
  clearTimeout: (id) => {
    clearTimeout(id);
  },
};

/** Calls `onDone` once: after `durationMs`, or earlier on `skip()`. */
export function createAutoAdvance(
  durationMs: number,
  onDone: () => void,
  timers: Timers = defaultTimers,
): AutoAdvance {
  let finished = false;
  const stop = () => {
    finished = true;
    timers.clearTimeout(id);
  };
  const id = timers.setTimeout(() => {
    if (finished) return;
    stop();
    onDone();
  }, durationMs);
  return {
    skip() {
      if (finished) return;
      stop();
      onDone();
    },
    cancel: stop,
  };
}
