import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import { api } from "../convex/_generated/api";
import schema from "../convex/schema";

const modules = import.meta.glob("../convex/**/*.ts");

test("examples.list returns stored texts and the quiz-core marker", async () => {
  const t = convexTest(schema, modules);
  await t.run(async (ctx) => {
    await ctx.db.insert("examples", { text: "hello" });
  });

  const result = await t.query(api.examples.list, {});

  expect(result).toEqual({ source: "quiz-core", texts: ["hello"] });
});
