// Fixture for tests/boundaries.test.ts, see cycle-a.ts.
import { cycleA } from "./cycle-a";

export const cycleB = "b";
export const callA = (): string => cycleA();
