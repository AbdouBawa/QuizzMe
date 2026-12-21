# ADR-0013: Antwortprüfung und Suche in quiz-core, Ländernamen als feste Tabellen

- **Status:** angenommen
- **Datum:** 2026-12-21
- **Entschieden von:** KI (Hauptsitzung hat den Plan geprüft)

## Kontext
T5 legt die Autocomplete-Suche laut Ticket in `geo-data`. `geo-data` darf von `quiz-core` aber nur Typen importieren (ADR-0009). Die Suche braucht dieselbe Normalisierung (Akzente, Groß/klein) und dieselbe Tippfehler-Distanz wie die Antwortprüfung in `quiz-core`. Eine zweite Kopie davon in `geo-data` würde auseinanderlaufen.

Außerdem sollten die Ländernamen laut Plan zur Laufzeit aus `Intl.DisplayNames` kommen. Browser, Node und Convex bringen aber unterschiedliche CLDR-Stände mit. Dann könnte der Server einen Namen ablehnen, den das Autocomplete im Browser gerade angeboten hat.

## Entscheidung
Die Logik liegt in `quiz-core`, die Daten in `geo-data`, der Zusammenbau im Quiz-Paket.

- `quiz-core/src/answer`: `normalize`, `damerauLevenshtein`, `createNameIndex` (`match` für die Antwortprüfung, `search` fürs Autocomplete) und `checkAnswer`.
- `geo-data`: nur Daten. Länder als JSON pro Kontinent, Namen als feste Tabellen `src/data/names/{de,en,fr}.json` und `countryNameEntries()` (alle Namen und Aliase pro Land).
- `quizzes/*/logic`: `createNameIndex(countryNameEntries())`.
- Die Namenstabellen erzeugt `scripts/generate-country-names.mjs` einmalig aus `Intl.DisplayNames`. Unschöne Kurzformen sind dort von Hand ersetzt (z. B. „Congo - Kinshasa“ → „DR Congo“, „Bosnia & Herzegovina“ → „Bosnia and Herzegovina“). Die Tabellen sind eingecheckt. Zur Laufzeit wird `Intl` nicht benutzt.
- Daten stehen in JSON statt in TS-Dateien. Für JSON gilt `max-lines` nicht. Daten sind kein Code; `parseCountries` prüft die Zeilen beim Laden und ein Test deckt das ab.

## Alternativen
- Suche in `geo-data` mit eigener Normalisierung: doppelter Code, Abweichungen zwischen Suche und Prüfung.
- Laufzeit-Import von `quiz-core` in `geo-data` erlauben: lockert die Paketgrenzen, verboten.
- `Intl.DisplayNames` zur Laufzeit: weniger Dateien, aber Namen hängen vom CLDR-Stand der jeweiligen Umgebung ab.

## Folgen
- Neue Sprache: Locale im Generator ergänzen, Skript laufen lassen, Tabellen einchecken.
- Neue CLDR-Versionen ändern nichts von selbst. Wer die Namen auffrischen will, startet das Skript erneut.
- Tests mit echten Daten für die Antwortprüfung liegen in einem Quiz-Paket (`packages/quizzes/flags/tests`), weil `geo-data` `quiz-core` nicht zur Laufzeit laden darf.
