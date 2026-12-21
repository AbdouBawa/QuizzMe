# ADR-0008: Lokales Convex ohne Account, Daten im Projekt

- **Status:** angenommen (Ort des Programms ist eine offene Frage an den Nutzer)
- **Datum:** 2026-12-21
- **Entschieden von:** KI

## Kontext
Convex braucht eine laufende Instanz, um seine Hilfsdateien (`convex/_generated`) zu erzeugen. Accounts legt nur der Nutzer an. Es darf nichts außerhalb des Projektordners verändert werden.

## Entscheidung
`scripts/convex-local.mjs` startet Convex im anonymen lokalen Modus (`CONVEX_AGENT_MODE=anonymous`) und setzt `HOME` auf den ignorierten Ordner `.local/convex-home/`. Dort liegt das Convex-Programm (etwa 185 MB). `convex/_generated` wird committet, damit `npm run build` ohne Convex läuft. Tests laufen mit `convex-test` ganz ohne Backend.

## Alternativen
Convex-Cloud-Projekt: braucht einen Account. Programm im Benutzerordner (`~/.cache/convex`): wäre eine Änderung außerhalb des Projekts.

## Folgen
Jede Kopie des Projekts lädt das Programm einmal selbst herunter. `convex dev` schreibt `packages/backend/AGENTS.md`, `CLAUDE.md` und `.gitignore` bei jedem Lauf neu.
