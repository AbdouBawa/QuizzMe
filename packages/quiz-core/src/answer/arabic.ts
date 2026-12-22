/** The Arabic article "al-" at the start of a word that goes on for at least two letters. */
const ARTICLE = /(^|\s)ال(?=\p{L}{2})/gu;

/** "الصين" → "صين": the name without articles; other names stay as they are. */
export function withoutArabicArticle(name: string): string {
  return name.replace(ARTICLE, "$1");
}
