# @quizzme/quiz-map

Das Karten-Quiz: Ein Land ist auf der Weltkarte markiert, die Spielerin nennt es (Auswahl oder Eingabe).

- **Exportiert:** `.` → `src/logic/index.ts` (für Server und Browser): `MAP_QUIZ_ID`, `mapQuiz`, `MapPrompt`, `isMapPrompt`, `isOnMap`, `mapShapeKey`, `mapShapeRef`, `shapeKeyOfRef`, `mapNeighbors`, `MAP_SHAPE_KEYS`, `EXCLUDED_FROM_MAP`. `./view` → `src/view/index.ts` (React, nur Browser): `MapQuestionPrompt` und `mapView` für die Registry der Duell-Ansichten.
- **Hängt ab von:** `@quizzme/quiz-core`, `@quizzme/geo-data` (Logik), `@quizzme/ui` (Ansicht); fremd: `world-atlas` (Karte 1:50 Mio.), `topojson-client`, `d3-geo`.
- **Frage:** Prompt ist nur `{ kind: "map", countryId }`. Im Online-Duell bekommt der Browser stattdessen `{ kind: "map-shape", shape }` mit der Nummer der Form (ADR-0019). Gefragt werden nur Länder mit Umriss auf der Karte; Tuvalu (`TV`) ist zu klein und steht in `EXCLUDED_FROM_MAP`.
- **Kartendaten:** `src/data/map-countries.json` ordnet jedem Land den Schlüssel seiner Form in `world-atlas/countries-50m.json` zu (ISO-Nummer, beim Kosovo der Name). Neu erzeugen mit `npm run generate -w @quizzme/quiz-map` (Skript `scripts/generate-map-ids.mjs` im Repo-Wurzelordner). Bewusst ohne Land: Somaliland, Nordzypern, Indian Ocean Ter., Siachen-Gletscher.
- **Ansicht:** Die Karte wird erst im Browser nachgeladen (eigener Chunk, `import()`), mit `geoNaturalEarth1` projiziert und auf das größte Teilstück des Ziellands gezoomt (`zoom.ts`, 4:3, mindestens 12 % der Weltbreite). Ein Ring markiert das Land. Farben nur über Theme-Variablen (`map-colors.ts`).
- **Ablenker:** `src/data/map-neighbors.json` liefert pro Land die Nachbarländer (gemeinsame Grenze, nächster Mittelpunkt zuerst), danach die nächsten Länder nach Abstand bis 8 Einträge. Neu erzeugen mit `npm run generate:neighbors -w @quizzme/quiz-map` (`scripts/map-neighbors.mjs`). Danach füllt derselbe Kontinent auf (ADR-0016).
