# @quizzme/geo-data

Länderdaten (ISO-Code, Kontinent, Schwierigkeit), Aliase und Ländernamen auf Deutsch, Englisch und Französisch; nur Daten, die Prüfung und Suche liegen in `@quizzme/quiz-core` (ADR-0013).

- **Exportiert:** `.` → `src/index.ts` (`countries`, `getCountry`, `countryName`, `countryNameEntries`, `parseCountries`)
- **Hängt ab von:** `@quizzme/config`, `@quizzme/quiz-core` (nur Typen)
- **Daten:**
  - `src/data/countries/<kontinent>.json`: 196 Einträge (UN-Staaten plus Kosovo, Palästina, Taiwan, Vatikanstadt) mit Stufe und Aliasen pro Sprache. Israel fehlt auf Wunsch des Nutzers. Die anderen Länderdaten (Namen, Karte, Nachbarn, ähnliche Flaggen, Flaggen-IDs) werden aus dieser Liste erzeugt.
  - `src/data/names/<sprache>.json`: feste Namenstabellen. Erzeugt mit `node scripts/generate-country-names.mjs` aus `Intl.DisplayNames`, unschöne Kurzformen dort von Hand ersetzt. Nach Änderungen an der Länderliste das Skript erneut laufen lassen.
- **Schwierigkeit (eigene Einstufung):** Kriterien sind die Bekanntheit des Landes (Größe, Wirtschaft, Präsenz in Medien und Sport) und wie unverwechselbar die Flagge ist. Leicht (44): sehr bekannt, Flagge eindeutig. Mittel (72): bekannt oder Flagge leicht verwechselbar. Schwer (81): kleine Staaten und Flaggen mit nahen Doppelgängern. Ein Quiz (z. B. die Karte) darf die Stufe später pro Item überschreiben.
