# QuizzMe: Fortschritt

Stand: 2026-12-22. Kurz halten (etwa eine Bildschirmseite). Ältere Details: Git-Historie dieser Datei, Fallen beim Arbeiten in `docs/ARCHITECTURE.md`.

## Stand

- Fertig: T1–T5, T7 Teil A (Duell-Backend), T8 (Karte), T8b (Hauptstädte), T6b (verwechselbare Antworten). Sperren gehärtet (Commit 68bf493).
- T6 im Browser spielbar gegen den Bot: `/de/play`. Flaggen, Karte und Hauptstädte, Leicht/Mittel/Schwer.
- GitHub-Prüfung: `.github/workflows/ci.yml` (npm ci, lint, typecheck, test, build, format:check, Node aus `.nvmrc`).

## In Arbeit

T6c (Hinweis-Knopf) und T7 Teil B (Online-Duell mit Einladungslink). Die offenen Prüfpunkte nach T6 sind erledigt.

Der Nutzer hat am 2026-12-22 ausnahmsweise alle Entscheidungen an die KI gegeben (Zeitrahmen etwa 1 Stunde) und korrigiert im Nachhinein. Accounts, Keys und Deploy bleiben bei ihm.

## Entscheidungen der KI zum Nachprüfen

- Test-Werkzeuge jsdom und @testing-library/react für Klick-Tests in `apps/web` (vom Nutzer erlaubt).
- Verlassen der Spielseite beendet das Spiel gegen den Bot, nur Neuladen stellt es wieder her.

## Als Nächstes

Danach dem Nutzer sagen, dass er deployen kann (Vercel Hobby + Convex Free, er legt die Konten an), dann Tickets in der Reihenfolge von `docs/TICKETS.md`.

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
