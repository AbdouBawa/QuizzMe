# @quizzme/geo-data

Länderdaten (ISO-Code, Kontinent, Schwierigkeit), Aliase und Ländernamen auf Deutsch, Englisch und Französisch; nur Daten, die Prüfung und Suche liegen in `@quizzme/quiz-core` (ADR-0013).

- **Exportiert:** `.` → `src/index.ts` (`countries`, `EXCLUDED_COUNTRY_IDS`, `getCountry`, `countryName`, `countryNameEntries`, `parseCountries`)
- **Hängt ab von:** `@quizzme/config`, `@quizzme/quiz-core` (nur Typen)
- **Daten:**
  - `src/data/countries/<kontinent>.json`: 197 Einträge (193 UN-Staaten plus Kosovo, Palästina, Taiwan, Vatikanstadt). `countries` enthält davon 196: Israel ist auf Wunsch des Nutzers ausgeschlossen. Ausgeschlossene IDs stehen an einer Stelle, `EXCLUDED_COUNTRY_IDS` in `src/countries.ts`, damit sie in keinem Quiz gefragt oder als falsche Antwort angeboten werden mit Stufe und Aliasen pro Sprache.
  - `src/data/names/<sprache>.json`: feste Namenstabellen. Erzeugt mit `node scripts/generate-country-names.mjs` aus `Intl.DisplayNames`, unschöne Kurzformen dort von Hand ersetzt. Nach Änderungen an der Länderliste das Skript erneut laufen lassen.
- **Schwierigkeit (eigene Einstufung):** Kriterien sind die Bekanntheit des Landes (Größe, Wirtschaft, Präsenz in Medien und Sport) und wie unverwechselbar die Flagge ist. Leicht (44): sehr bekannt, Flagge eindeutig. Mittel (72): bekannt oder Flagge leicht verwechselbar. Schwer (81): kleine Staaten und Flaggen mit nahen Doppelgängern. Ein Quiz (z. B. die Karte) darf die Stufe später pro Item überschreiben.
