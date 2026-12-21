import { getCountry, NAME_LOCALES, type NameLocale } from "@quizzme/geo-data";
import type { NameEntry } from "@quizzme/quiz-core";
import table from "../data/capitals.json";

/** Capital of one country: names per locale (first = display name), aliases, position. */
export interface Capital {
  readonly countryId: string;
  readonly names: Readonly<Record<NameLocale, readonly string[]>>;
  readonly aliases: readonly string[];
  /** Latitude and longitude in degrees. */
  readonly latlng: readonly [number, number];
}

interface RawCapital {
  readonly names: Readonly<Record<NameLocale, readonly string[]>>;
  readonly aliases: readonly string[];
  readonly latlng: readonly number[];
}

/** Validates the JSON rows (JSON only gives `number[]`) and narrows them to `Capital`. */
export function parseCapitals(rows: Readonly<Record<string, RawCapital>>): Capital[] {
  return Object.entries(rows).map(([countryId, row]) => {
    const [lat, lng] = row.latlng;
    if (row.latlng.length !== 2 || lat === undefined || lng === undefined) {
      throw new Error(`Invalid latlng for ${countryId}`);
    }
    for (const locale of NAME_LOCALES) {
      if (row.names[locale].length === 0) throw new Error(`No ${locale} name for ${countryId}`);
    }
    return { countryId, names: row.names, aliases: row.aliases, latlng: [lat, lng] };
  });
}

/** Capitals of all countries in @quizzme/geo-data (excluded countries are left out), by country id. */
export const CAPITALS: ReadonlyMap<string, Capital> = new Map(
  parseCapitals(table)
    .filter((capital) => getCountry(capital.countryId) !== undefined)
    .map((capital) => [capital.countryId, capital]),
);

function toNameLocale(locale: string): NameLocale {
  const language = locale.toLowerCase().split(/[-_]/)[0];
  return NAME_LOCALES.find((candidate) => candidate === language) ?? "en";
}

/** Display name of a capital; unknown locales fall back to English, unknown ids to the id. */
export function capitalName(countryId: string, locale: string): string {
  return CAPITALS.get(countryId)?.names[toNameLocale(locale)][0] ?? countryId;
}

/** Every accepted capital name per country: all names in all locales plus aliases. */
export function capitalNameEntries(): NameEntry[] {
  return [...CAPITALS.values()].map((capital) => ({
    id: capital.countryId,
    names: [...NAME_LOCALES.flatMap((locale) => capital.names[locale]), ...capital.aliases],
  }));
}
