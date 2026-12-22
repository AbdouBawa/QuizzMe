import type { NameEntry } from "@quizzme/quiz-core";
import { countries, NAME_LOCALES, type NameLocale } from "./countries";
import ar from "./data/names/ar.json";
import de from "./data/names/de.json";
import en from "./data/names/en.json";
import fr from "./data/names/fr.json";

/**
 * Display names per locale. Generated once from Intl.DisplayNames (CLDR) by
 * scripts/generate-country-names.mjs and committed, so server and browsers agree exactly.
 */
const TABLES: Readonly<Record<NameLocale, Readonly<Record<string, string>>>> = {
  de,
  en,
  fr,
  ar,
};

function toNameLocale(locale: string): NameLocale {
  const language = locale.toLowerCase().split(/[-_]/)[0];
  return NAME_LOCALES.find((candidate) => candidate === language) ?? "en";
}

/** Display name of a country; unknown locales fall back to English, unknown ids to the id. */
export function countryName(id: string, locale: string): string {
  return TABLES[toNameLocale(locale)][id] ?? id;
}

/** Every accepted name per country: display names in all locales plus all aliases. */
export function countryNameEntries(): NameEntry[] {
  return countries.map((country) => ({
    id: country.id,
    names: NAME_LOCALES.flatMap((locale) => [
      countryName(country.id, locale),
      ...(country.aliases[locale] ?? []),
    ]),
  }));
}
