# ADR-0007: Pakete als TypeScript-Quellcode einbinden

- **Status:** angenommen
- **Datum:** 2026-12-21
- **Entschieden von:** KI

## Kontext
Das Monorepo (ADR-0002) hat viele kleine Pakete. Jedes Paket einzeln zu bauen, kostet Zeit und Konfiguration.

## Entscheidung
`exports` in jeder `package.json` zeigt direkt auf `src/…`. Es gibt keinen Build-Schritt pro Paket. Next übersetzt die Pakete über `transpilePackages`, Convex bündelt sie selbst (esbuild), Vitest und TypeScript lesen sie direkt. Quiz-Pakete haben zwei Einstiege: Logik (`.`) und Ansicht (`./view`). In T1 ist das mit je einem echten Import geprüft (Backend → `quiz-core`, Web → `quiz-flags/view`).

## Alternativen
Jedes Paket mit eigenem Build (`dist/`): mehr Skripte, langsamere Rückmeldung, ohne Nutzen, solange nichts veröffentlicht wird.

## Folgen
Ein neues Paket muss in `transpilePackages` der Web-App eingetragen werden, sobald die App es benutzt.
