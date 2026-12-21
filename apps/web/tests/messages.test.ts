import { describe, expect, test } from "vitest";
import de from "../messages/de.json";
import en from "../messages/en.json";

// Collects all leaf keys as dotted paths, e.g. "Home.greeting".
function keyPaths(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) =>
    keyPaths(child, prefix ? `${prefix}.${key}` : key),
  );
}

describe("messages", () => {
  test("de.json and en.json have the same keys", () => {
    expect(keyPaths(en).toSorted()).toEqual(keyPaths(de).toSorted());
  });
});
