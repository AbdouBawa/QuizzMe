# ADR-0019: Karte und Hauptstädte online

- **Status:** angenommen
- **Datum:** 2026-12-22
- **Entschieden von:** Nutzer (alle drei Quizze online), KI (Umsetzung)

## Kontext

Online gab es nur Flaggen. Der Nutzer will auch Karte und Hauptstädte gegen Freunde spielen. Die Regel aus `docs/HANDOVER.md` lautet: Die Lösung verlässt den Server erst nach dem Ende der Runde. Bei Flaggen hilft eine undurchsichtige Asset-ID (ADR-0015). Bei den anderen beiden zeigt die Frage selbst schon mehr.

## Entscheidung

- **Karte:** Der Client bekommt `{ kind: "map-shape", shape }`, die Nummer der markierten Form (ISO-Nummer, z. B. `148`), nie die Länder-ID oder den Namen. Kosovo hat keine ISO-Nummer, seine Form heißt in den Kartendaten „Kosovo“. Dafür steht `000`.
- **Hauptstädte:** Der Client bekommt `{ kind: "capital", countryId }`. Das Land ist die Frage und steht groß auf dem Bildschirm, es zu verstecken bringt nichts. Weil die Antworten intern auch Länder-IDs sind, verrät die ID bei Auswahlfragen die richtige Antwort, wenn jemand die Daten mitliest.
- Welche Quizze es online gibt, steht einmal in `quizIdValidator` (`packages/backend/convex/validators.ts`). Fehlt eines davon in `registry.ts`, meldet TypeScript das.
- Die Karte wird ab der Lobby geladen (`preload` in der Quiz-Registry). Sonst liefe die Uhr der ersten Frage, während die Karte noch lädt.

## Alternativen

- **Karte als fertiges Bild vom Server:** mehr Daten und Aufwand, der Umriss bleibt trotzdem erkennbar.
- **Neue Zufalls-IDs für die Antworten in jedem Duell:** Der Server müsste die Namen in allen Sprachen mitschicken. Wer Daten mitliest, kann die Hauptstadt zum gezeigten Land aber auch einfach nachschlagen.

## Folgen

- **Restrisiko, bewusst akzeptiert:** Mit Werkzeugen kann man bei Karte und Hauptstädten schummeln, bei Hauptstädten am leichtesten. Auf dem Bildschirm wird die Lösung vorher nicht verraten. Für Spiele unter Freunden reicht das, für eine Rangliste müsste man neu entscheiden.
- **Ergänzung zu ADR-0014:** `online.state` antwortet auch einem Gast ohne Namen, aber nur mit der Vorschau (Name des Einladenden, Quiz, Stufe, ob noch Platz ist). So sieht ein Freund vor dem Beitritt, was gespielt wird. Dafür braucht er den Einladungscode.
- `packages/backend/tests/duel-security.test.ts` prüft für jedes Quiz, was vor dem Rundenende beim Client ankommt.
- Ein neues Quiz braucht online: Eintrag in `quizIdValidator`, Draht-Prompt in `registry.ts`, Ansicht, die ihn versteht.
