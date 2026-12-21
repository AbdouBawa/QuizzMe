import { QUIZ_CORE_PLACEHOLDER } from "@quizzme/quiz-core";
import { query } from "./_generated/server";

// Example query until T7. The quiz-core import proves that Convex bundles workspace packages from TS source.
export const list = query({
  args: {},
  handler: async (ctx) => {
    const examples = await ctx.db.query("examples").collect();
    return { source: QUIZ_CORE_PLACEHOLDER, texts: examples.map((example) => example.text) };
  },
});
