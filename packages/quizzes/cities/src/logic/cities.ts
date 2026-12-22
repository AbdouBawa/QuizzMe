// The cities of the city quiz (docs/research/staedte-liste.md): data, levels and distances.
import type { Level, NameEntry, QuizItem } from "@quizzme/quiz-core";
import data from "../data/cities.json";

export interface CityNames {
  readonly de: string;
  readonly en: string;
  readonly ar: string;
}

/** A row of data/cities.json. `country` is ISO alpha-2, `fame` runs from 0 to 100. */
export interface CityRow {
  readonly id: string;
  readonly country: string;
  readonly names: CityNames;
  readonly aliases: readonly string[];
  readonly lon: number;
  readonly lat: number;
  readonly fame: number;
}

export interface City extends CityRow, QuizItem {}

/** The 40 best known cities are easy, the next 40 medium, the rest hard. */
const PER_LEVEL = 40;

function levelOf(rank: number): Level {
  if (rank < PER_LEVEL) return "easy";
  return rank < 2 * PER_LEVEL ? "medium" : "hard";
}

function withLevels(rows: readonly CityRow[]): City[] {
  const byFame = rows.toSorted((a, b) => b.fame - a.fame);
  const ranks = new Map(byFame.map((row, rank) => [row.id, rank]));
  return rows.map((row) => ({ ...row, level: levelOf(ranks.get(row.id) ?? rows.length) }));
}

export const cities: readonly City[] = withLevels(data);

const byId = new Map(cities.map((city) => [city.id, city]));

export function getCity(id: string): City | undefined {
  return byId.get(id);
}

/** Name of a city in the given language (English for other languages, the id if unknown). */
export function cityName(id: string, locale: string): string {
  const names = byId.get(id)?.names;
  if (names === undefined) return id;
  const [language] = locale.split("-");
  return language === "de" || language === "ar" ? names[language] : names.en;
}

/** All accepted names of every city, for typing and autocomplete. */
export function cityNameEntries(): NameEntry[] {
  return cities.map(({ id, names, aliases }) => ({
    id,
    names: [names.de, names.en, names.ar, ...aliases],
  }));
}

export interface GeoPoint {
  readonly lon: number;
  readonly lat: number;
}

const EARTH_RADIUS_KM = 6371;
const radians = (degrees: number): number => (degrees * Math.PI) / 180;

/** Great circle distance. */
export function distanceKm(a: GeoPoint, b: GeoPoint): number {
  const cosine =
    Math.sin(radians(a.lat)) * Math.sin(radians(b.lat)) +
    Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * Math.cos(radians(a.lon - b.lon));
  return EARTH_RADIUS_KM * Math.acos(Math.min(1, Math.max(-1, cosine)));
}

/** The other cities, nearest first. */
export function citiesByDistance(point: GeoPoint): { city: City; km: number }[] {
  return cities
    .map((city) => ({ city, km: distanceKm(point, city) }))
    .filter(({ km }) => km > 0)
    .toSorted((a, b) => a.km - b.km);
}
