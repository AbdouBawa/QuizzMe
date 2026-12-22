import { describe, expect, test } from "vitest";
import ar from "../messages/ar.json";
import de from "../messages/de.json";
import en from "../messages/en.json";

// Collects all leaf keys as dotted paths, e.g. "Home.greeting".
function keyPaths(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) =>
    keyPaths(child, prefix ? `${prefix}.${key}` : key),
  );
}

/** The placeholders of every text, e.g. "Result.score" → ["me", "opponent"]. */
function placeholders(value: unknown, prefix = ""): Map<string, string[]> {
  if (typeof value === "string") {
    const names = [...value.matchAll(/\{(\w+)[,}]/g)].map((match) => match[1] ?? "");
    return new Map([[prefix, [...new Set(names)].toSorted()]]);
  }
  if (typeof value !== "object" || value === null) return new Map();
  return new Map(
    Object.entries(value).flatMap(([key, child]) => [
      ...placeholders(child, prefix ? `${prefix}.${key}` : key),
    ]),
  );
}

describe("messages", () => {
  const others: [string, unknown][] = [
    ["en", en],
    ["ar", ar],
  ];

  test.each(others)("%s.json has the same keys as de.json", (_locale, messages) => {
    expect(keyPaths(messages).toSorted()).toEqual(keyPaths(de).toSorted());
  });

  test.each(others)("%s.json fills in the same values as de.json", (_locale, messages) => {
    const expected = placeholders(de);
    for (const [path, names] of placeholders(messages)) {
      expect(names, path).toEqual(expected.get(path));
    }
  });
});
