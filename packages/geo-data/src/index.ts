// Public API of @quizzme/geo-data: country data and names only (matching lives in quiz-core).
export {
  countries,
  EXCLUDED_COUNTRY_IDS,
  getCountry,
  NAME_LOCALES,
  parseCountries,
  type Continent,
  type Country,
  type NameLocale,
} from "./countries";
export { countryName, countryNameEntries } from "./names";
