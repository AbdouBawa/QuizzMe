const LIGATURES: Readonly<Record<string, string>> = {
  ß: "ss",
  æ: "ae",
  œ: "oe",
  ø: "o",
  đ: "d",
  ł: "l",
  ı: "i",
  // Arabic letters that are often written one for the other.
  ة: "ه",
  ى: "ي",
};

/**
 * Canonical form for comparing names: lower case, no accents, no punctuation,
 * single spaces, no Arabic vowel signs, hamzas or stretching strokes. "Côte d’Ivoire" → "cote d ivoire".
 */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\p{M}\u0640]/gu, "")
    .replace(/[ßæœøđłıةى]/g, (char) => LIGATURES[char] ?? char)
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
