// Requirement: the picture of an online question must not name the country anywhere in its file.
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { describe, expect, test } from "vitest";
import { neutralSvg } from "../neutral-svg.mjs";

const require = createRequire(
  new URL("../../packages/quizzes/flags/package.json", import.meta.url),
);
const flagsDir = join(dirname(require.resolve("flag-icons/package.json")), "flags/4x3");
const files = readdirSync(flagsDir).filter((file) => file.endsWith(".svg"));

const idsIn = (svg: string) => [...svg.matchAll(/\sid="([^"]*)"/g)].map((match) => match[1]);
const referencesIn = (svg: string) =>
  [...svg.matchAll(/(?:href="#|url\(#)([^")]*)/g)].map((match) => match[1]);
/** Shapes, colors and positions, without the references. */
const drawingIn = (svg: string) =>
  [...svg.matchAll(/\s(?:d|fill|stroke-width|transform)="[^"]*"/g)]
    .map(([attribute]) => attribute)
    .filter((attribute) => !attribute.includes("url("));

describe("neutralSvg", () => {
  test("renames ids and their references, and nothing else", () => {
    const svg =
      '<svg id="flag-icons-sz"><path id="sz-a" fill="#fff" stroke-width="2"/>' +
      '<use xlink:href="#sz-a"/><g clip-path="url(#sz-a)" aria-label="Eswatini"/></svg>';
    expect(neutralSvg(svg)).toBe(
      '<svg id="a0"><path id="a1" fill="#fff" stroke-width="2"/>' +
        '<use xlink:href="#a1"/><g clip-path="url(#a1)"/></svg>',
    );
  });

  test("a reference to a missing id is an error, not a broken picture", () => {
    expect(() => neutralSvg('<svg><use href="#gone"/></svg>')).toThrow("gone");
  });

  test("there are flags to check", () => {
    expect(files.length).toBeGreaterThan(190);
  });

  test.each(files)("%s names no country and keeps its picture", (file) => {
    const source = readFileSync(join(flagsDir, file), "utf8");
    const svg = neutralSvg(source);
    const ids = idsIn(svg);
    expect(svg).not.toMatch(/flag-icons|aria-label|<title|<desc|<text|<!--|\sclass=|\sdata-/);
    expect(ids).toEqual(ids.map((_, index) => `a${String(index)}`));
    for (const reference of referencesIn(svg)) expect(ids).toContain(reference);
    expect(referencesIn(svg)).toHaveLength(referencesIn(source).length);
    // Drawing data is untouched.
    expect(drawingIn(svg)).toEqual(drawingIn(source));
  });
});
