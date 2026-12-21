# QuizzMe: Fortschritt

Stand: 2026-12-22. Kurz halten (etwa eine Bildschirmseite). Ältere Details: Git-Historie dieser Datei, Fallen beim Arbeiten in `docs/ARCHITECTURE.md`.

## Stand

- Fertig: T1–T5, T7 Teil A (Duell-Backend), T8 (Karte), T8b (Hauptstädte), T6b (verwechselbare Antworten). Sperren gehärtet (Commit 68bf493).
- T6 im Browser spielbar gegen den Bot: `/de/play`. Flaggen, Karte und Hauptstädte, Leicht/Mittel/Schwer.
- GitHub-Prüfung: `.github/workflows/ci.yml` (npm ci, lint, typecheck, test, build, format:check, Node aus `.nvmrc`).

## In Arbeit

Aufräumen (T5c) und T6 sind fertig (Commit 26bc68c): drei Quizze gegen den Bot, Aufgeben, Neuladen behält das Spiel, Israel raus. Offene Punkte aus der unabhängigen Prüfung, vor T6c erledigen:

1. Spiel verlassen per Zurück-Knopf oder Kopfzeilen-Link lässt den Spielstand gespeichert. Beim Verlassen der Seite (Unmount) löschen, nur echtes Neuladen stellt wieder her.
2. `local-duel-storage.ts`: beim Wiederherstellen prüfen, dass `results[i].itemId`/`index` zu den neu gebauten Fragen passen, sonst ignorieren.
3. Test „normal beendetes Spiel → nach Neuladen Ergebnis“ (der jetzige Test nutzt einen aufgegebenen Stand, den die App nie speichert).
4. `packages/backend/README.md`: Schwierigkeit heißt jetzt `easy|medium|hard`.
5. Schwache Tests: Abbrechen/Bestätigen von „Aufgeben“ in der Oberfläche, Restzeit am Weiter-Knopf, Enter im Tippfeld (Autocomplete), Israel-Test muss prüfen, dass die Nachbarländer überhaupt vorkommen, `rejects.toThrow` mit erwarteter Meldung, `DUEL_CONFIG` statt Zahl 10.
6. Spielstand nur bei echten Änderungen speichern, nicht bei jedem Timer-Tick.

## Als Nächstes

T6c Hinweis-Knopf (Plan steht im Ticket), dann T7 Teil B (Online-Duell mit Einladungslink). Danach dem Nutzer sagen, dass er deployen kann (Vercel Hobby + Convex Free, er legt die Konten an), danach Tickets in der Reihenfolge von `docs/TICKETS.md`.

## Offene Fragen an den Nutzer

- `.claude/worktrees/**` in `.oxlintrc.json` ignorieren? Sonst prüft `eslint .` die Helfer-Kopien mit und stürzt bei mehreren ab.
- Node: Auf dem Mac läuft Node 26, `.nvmrc` sagt 22. Lokal auf 22 wechseln (nvm/fnm) oder `.nvmrc` anheben?
- „Schnelles Spiel“ gegen fremde Gegner? Bisher nur Einladungslink.
- Kein Convex Auth, sondern eigenes Gast-Token (ADR-0014). In Ordnung?
- Flaggen-IDs im Duell sind fest (ADR-0015), mit viel Aufwand erratbar. Für Spiele unter Freunden in Ordnung?
- Lokales Convex-Programm (170 MB) liegt in `.local/convex-home/`. Lieber in `~/.cache/convex`?
- `npm run build` lädt die Schrift einmal aus dem Internet. Jeder `next`-Befehl legt den leeren Ordner `~/Library/Preferences/nextjs-nodejs` an. Beides in Ordnung?

## Gekürzt

- Karten-Quiz nur gegen den Bot, nicht online (die Lösung steckt in der Form auf der Karte).
- Keine Wahl von Fragenanzahl und Zeit (Nutzerwunsch, damit Gegner dieselben Einstellungen haben).
- `ProgressStore` nur als Interface, Umsetzung kommt mit dem Lernmodus.
- Linkcheck prüft keine `#Anker` (ADR-0012). Einige Markdown-Stilregeln sind aus (deutsche Prosa, breite Tabellen).
