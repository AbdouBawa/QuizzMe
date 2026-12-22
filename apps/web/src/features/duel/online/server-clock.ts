// The server decides all times; the device clock may be wrong by minutes. The offset between the
// two is measured once, so countdowns are right on every device. It is used for display only.

export interface ClockSample {
  readonly sentAt: number;
  readonly serverNow: number;
  readonly receivedAt: number;
}

/** What to add to the device time to get the server time (assumes equal travel times). */
export function clockOffset({ sentAt, serverNow, receivedAt }: ClockSample): number {
  return serverNow - (sentAt + receivedAt) / 2;
}

const SAMPLES = 2;

/** Measures twice and keeps the faster answer: the shorter the trip, the smaller the error. */
export async function measureOffset(
  fetchServerNow: () => Promise<number>,
  deviceNow: () => number = Date.now,
): Promise<number> {
  let best: ClockSample | null = null;
  for (let i = 0; i < SAMPLES; i++) {
    const sentAt = deviceNow();
    const serverNow = await fetchServerNow();
    const sample = { sentAt, serverNow, receivedAt: deviceNow() };
    const trip = sample.receivedAt - sample.sentAt;
    if (best === null || trip < best.receivedAt - best.sentAt) best = sample;
  }
  return best === null ? 0 : clockOffset(best);
}

/** Time from `now` until `end`, never below zero or above `max`. */
export function timeLeft(end: number, now: number, max: number): number {
  return Math.min(max, Math.max(0, end - now));
}
