import { readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { countries } from "@quizzme/geo-data";
import { describe, expect, test } from "vitest";

const require = createRequire(import.meta.url);
const flagDir = join(dirname(require.resolve("flag-icons/package.json")), "flags/4x3");

describe("flag assets", () => {
  test("every country has a flag SVG in flag-icons", () => {
    const files = new Set(readdirSync(flagDir));
    const missing = countries.filter((c) => !files.has(`${c.id.toLowerCase()}.svg`));
    expect(missing.map((c) => c.id)).toEqual([]);
  });
});
