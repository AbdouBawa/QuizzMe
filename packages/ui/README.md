# @quizzme/ui

Die eine freigegebene Schicht über MUI: M3-Expressive-Theme (Farben, Formen, Schrift, Bewegung) und die Bausteine, die die App benutzt; Hex-Farben gibt es nur in `src/theme/`.

- **Exportiert:** `.` → `src/index.ts` (Theme-Provider und Bausteine). `./world-map` → `src/world-map/index.ts` (nur Browser): Weltkarte laden (`useWorld`, `useWorldAtlas`), Zoom-Ausschnitt und Kartenfarben. Eigener Unterpfad, damit die Kartendaten nur auf Seiten mit Karte landen
- **Hängt ab von:** `@quizzme/config`, MUI, Emotion, `d3-geo`, `topojson-client`, `world-atlas`
