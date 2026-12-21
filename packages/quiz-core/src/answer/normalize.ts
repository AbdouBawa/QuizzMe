const LIGATURES: Readonly<Record<string, string>> = {
  ß: "ss",
  æ: "ae",
  œ: "oe",
  ø: "o",
  đ: "d",
  ł: "l",
  ı: "i",
};

/**
 * Canonical form for comparing names: lower case, no accents, no punctuation,
 * single spaces. "Côte d’Ivoire" → "cote d ivoire".
 */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[ßæœøđłı]/g, (char) => LIGATURES[char] ?? char)
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
