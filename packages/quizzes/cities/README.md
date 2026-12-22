# @quizzme/quiz-cities

Das Städte-Quiz: Ein Punkt ist auf der Weltkarte markiert, die Spielerin nennt die Stadt (Auswahl oder Eingabe).

- **Exportiert:** `.` → `src/logic/index.ts` (für Server und Browser): `CITIES_QUIZ_ID`, `citiesQuiz`, `CityPrompt`, `CityPointPrompt`, `isCityPrompt`, `cities`, `getCity`, `cityName`, `cityNameEntries`, `cityNameIndex`, `distanceKm`, `citiesByDistance`. `./view` → `src/view/index.ts` (React, nur Browser): `CityQuestionPrompt`, `CitiesPreview`, `preloadCityMap`.
- **Hängt ab von:** `@quizzme/quiz-core` (Logik), `@quizzme/ui` (Ansicht, Weltkarte aus `@quizzme/ui/world-map`).
- **Daten:** `src/data/cities.json`, 120 Städte mit `country` (ISO alpha-2, Hongkong als CN), Namen (de/en/ar), Aliasen, Koordinaten und `fame`. Regeln und Quellen: `docs/research/staedte-liste.md`. Stufe: nach `fame` die ersten 40 leicht, die nächsten 40 mittel, der Rest schwer.
- **Falsche Antworten:** aus den 8 nächsten Städten, die mindestens 150 km entfernt sind.
- **Frage:** lokal `{ kind: "city", cityId }`, im Online-Duell nur `{ kind: "city-point", lon, lat }` (ADR-0022).
- **Ansicht:** Ausschnitt um die Stadt, Punkt mit Ring, Zoom (Knöpfe, Rad, zwei Finger) und Ziehen, kleine Weltkarte unten links. Der Name steht erst nach dem Auflösen an der Karte. Sehr kleine Karten (Lernmodus: Vergleich und Verwechslungen) sind stehende Bilder ohne Knöpfe, kleine Karte, Zoom und Ziehen.
