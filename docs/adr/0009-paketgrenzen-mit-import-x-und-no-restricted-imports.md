# ADR-0009: Paketgrenzen mit einer zusammengeführten Import-Sperre und import-x

- **Status:** angenommen
- **Datum:** 2026-12-21
- **Entschieden von:** KI (Ticket T2)

## Kontext
`docs/ARCHITECTURE.md` legt fest, welche Pakete welche anderen benutzen dürfen, dass es keine Zirkelbezüge gibt, dass reine Logik kein React, Next, MUI, Convex oder Browser-Objekte anfasst und dass Bereiche der Oberfläche (Features) einander nicht importieren. Der Linter soll das prüfen. Falle der flat config: Zwei Blöcke mit derselben Regel (`no-restricted-imports`) für eine Datei überschreiben sich, der spätere gewinnt.

## Entscheidung
Die Grenzen stehen als Tabelle in `packages/config/eslint/boundaries.mjs`. Ein Helfer (`restrictedImports`) baut daraus pro Bereich **genau eine** Regel `@typescript-eslint/no-restricted-imports` mit allen Mustern. Jede Datei fällt in genau einen Bereich; Ausnahmen (Root-Layout mit MUI-Integration, `apps/web/src/convex/`) werden im allgemeinen Block per `ignores` ausgeschlossen und bekommen einen eigenen, vollständigen Block.

- Erlaubte Paketkanten: alle `@quizzme/*`, die nicht erlaubt sind, sind gesperrt. Kanten „nur Typen“ (z. B. `geo-data → quiz-core`) nutzen `allowTypeImports`.
- Fremde Bibliotheken: React, Next, next-intl, MUI, Emotion und Convex je nach Bereich gesperrt; das Backend darf nie `/view`-Einstiege importieren.
- Browser-Objekte: `no-restricted-globals` (window, document, …) für `quiz-core`, `geo-data`, Quiz-Logik und Backend.
- Features: Pro Ordner unter `apps/web/src/features/` entsteht beim Laden der Konfiguration ein eigener Block. Er sperrt `@/features/<anderes>` und relative Importe nach oben (`../`). Innerhalb eines Features gilt `./`, sonst der `@/`-Alias.
- `eslint-plugin-import-x`: `no-cycle` (Zirkelbezüge) und `no-relative-packages` (keine relativen Pfade in ein anderes Paket), mit dem TypeScript-Resolver.
- Hex-Farben: `no-restricted-syntax` auf Text und Template-Strings, außer in `packages/ui/src/theme/`.
- Ein Test (`packages/config/tests/`) prüft mit absichtlichen Verstößen, dass jede Grenze greift.

## Alternativen
`eslint-plugin-boundaries`: Gebaut für genau diesen Zweck, aber Version 7 hat gerade ein neues Konfigurationsmodell bekommen und erkennt keine Zirkelbezüge, `import-x` wäre also trotzdem nötig. Zwei Mechanismen für dieselben Grenzen wären unübersichtlicher. `import-x/no-restricted-paths` für Features: braucht aufgelöste Dateien, ein Querimport auf ein noch nicht existierendes Feature würde nicht gemeldet und ließe sich ohne zweites Feature nicht testen.

## Folgen
Eine neue Paketkante heißt: Tabelle in `boundaries.mjs` und den Pfeil in ARCHITECTURE gemeinsam ändern, der Test zeigt den Rest. Neue Features bekommen ihre Sperre automatisch. Relative Importe nach oben sind in Features verboten, auch innerhalb desselben Features (dann `@/features/<feature>/…`).
