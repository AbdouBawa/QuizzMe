// Fixture for tests/boundaries.test.ts: a deliberate import cycle (cycle-a -> cycle-b -> cycle-a).
// Excluded from linting via ignorePatterns in .oxlintrc.json; the test lints it explicitly.
import { cycleB } from "./cycle-b";

export const cycleA = (): string => `a${cycleB.length.toString()}`;
