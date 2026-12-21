/** Current time in milliseconds. On the server: Date.now() inside a mutation; in tests: a fake. */
export interface Clock {
  now(): number;
}

/** Clock for tests and replays. */
export function createFixedClock(start: number): Clock & { advance(ms: number): void } {
  let current = start;
  return {
    now: () => current,
    advance(ms: number) {
      current += ms;
    },
  };
}
