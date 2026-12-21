import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { findBrokenLinks, findMarkdown, linkTargets } from "../check-doc-links.mjs";

describe("linkTargets", () => {
  test("finds links but not code", () => {
    const md = "[a](./a.md) and `[b](./b.md)`\n```\n[c](./c.md)\n```\n[d](https://x.y) [e](#top)";
    expect(linkTargets(md)).toEqual(["./a.md", "https://x.y", "#top"]);
  });
});

describe("findBrokenLinks", () => {
  test("reports only missing relative files", () => {
    const root = mkdtempSync(join(tmpdir(), "doc-links-"));
    mkdirSync(join(root, "docs"));
    writeFileSync(join(root, "docs", "ok.md"), "x");
    writeFileSync(
      join(root, "docs", "a.md"),
      "[ok](ok.md#anchor) [web](https://example.com) [gone](missing.md) [dir](../docs)",
    );
    const files = findMarkdown(root, root);
    expect(files.toSorted()).toEqual(["docs/a.md", "docs/ok.md"]);
    expect(findBrokenLinks(root, files)).toEqual(["docs/a.md: kaputter Link missing.md"]);
  });
});
