import type { Suggestion } from "@/features/duel/registry";

/**
 * What a typed answer submits: an explicitly chosen suggestion wins, otherwise the first
 * suggestion for the typed text, and only without suggestions the raw text (still checked
 * typo-tolerantly). So "ando" + Enter submits "Andorra", not "ando".
 */
export function resolveTypedAnswer(
  typed: string,
  suggestions: readonly Suggestion[],
  chosen: Suggestion | null = null,
): string {
  if (chosen) return chosen.label;
  return suggestions[0]?.label ?? typed;
}
