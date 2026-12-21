import type { Level } from "@quizzme/quiz-core";
import africa from "./data/countries/africa.json";
import americas from "./data/countries/americas.json";
import asia from "./data/countries/asia.json";
import europe from "./data/countries/europe.json";
import oceania from "./data/countries/oceania.json";

export type Continent = "africa" | "americas" | "asia" | "europe" | "oceania";

/** Languages with names and aliases. */
export type NameLocale = "de" | "en" | "fr";
export const NAME_LOCALES: readonly NameLocale[] = ["de", "en", "fr"];

/** A country: ISO 3166-1 alpha-2 id (upper case), continent, default difficulty, aliases. */
export interface Country {
  readonly id: string;
  readonly continent: Continent;
  readonly level: Level;
  readonly aliases: Readonly<Partial<Record<NameLocale, readonly string[]>>>;
}

const LEVEL_VALUES: readonly string[] = ["easy", "medium", "hard"] satisfies Level[];

function isLevelValue(value: string): value is Level {
  return LEVEL_VALUES.includes(value);
}

interface RawCountry {
  readonly id: string;
  readonly level: string;
  readonly aliases: Readonly<Partial<Record<NameLocale, readonly string[]>>>;
}

/** Validates the JSON rows (JSON only gives `string`) and narrows them to `Country`. */
export function parseCountries(continent: Continent, rows: readonly RawCountry[]): Country[] {
  return rows.map((row) => {
    if (!/^[A-Z]{2}$/.test(row.id)) throw new Error(`Invalid country id "${row.id}"`);
    if (!isLevelValue(row.level)) throw new Error(`Invalid level "${row.level}" for ${row.id}`);
    return { id: row.id, continent, level: row.level, aliases: row.aliases };
  });
}

/**
 * Countries that are deliberately not part of the quizzes (product decision of the user,
 * 2026-12-22). They are dropped here, in the one place every quiz, option list and name index
 * reads from, so they are never asked and never offered as a wrong option.
 */
export const EXCLUDED_COUNTRY_IDS: readonly string[] = ["IL"];

/** All 196 countries (the 197 in the data files minus EXCLUDED_COUNTRY_IDS), sorted by id. */
export const countries: readonly Country[] = [
  ...parseCountries("africa", africa),
  ...parseCountries("americas", americas),
  ...parseCountries("asia", asia),
  ...parseCountries("europe", europe),
  ...parseCountries("oceania", oceania),
]
  .filter((country) => !EXCLUDED_COUNTRY_IDS.includes(country.id))
  .toSorted((a, b) => a.id.localeCompare(b.id));

const byId = new Map(countries.map((country) => [country.id, country]));

export function getCountry(id: string): Country | undefined {
  return byId.get(id);
}
