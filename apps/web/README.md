# @quizzme/web

Die Next.js-App (App Router) mit Seiten unter `src/app/[locale]`, Oberflächen-Bereichen in `src/features/` und allen Texten in `messages/de.json` und `messages/en.json`; Vercel-Root-Directory.

- **Exportiert:** nichts (ist die App)
- **Hängt ab von:** `@quizzme/ui`, `@quizzme/quiz-flags` (Ansicht), `@quizzme/config`, `convex` und `@quizzme/backend` (beide nur in `src/convex/`); weitere laut `docs/ARCHITECTURE.md`

## Lernmodus

- `src/features/learn/`: Übersicht und Übungsrunde. Seite: `/learn` (mit `?quiz=map` direkt zur Karte).
- `src/progress/`: Lernstand im `localStorage` (Schlüssel `quizzme.learning.v1`). Duelle tragen ihre Runden hier ein.
- `src/quiz/`: Quiz-Bausteine, die Duell und Lernmodus teilen.

## Online-Duell

- `src/convex/`: Provider, Hooks und Fehlercodes; nur hier wird Convex importiert.
- `src/features/duel/online/`: Name, Lobby, Duell und Ergebnis. Seiten: `/invite` (Duell erstellen) und `/d/[code]` (Einladungslink).
- `src/features/duel/party/`: Lobby für mehrere, benutzt die Bausteine aus `online/` und `question/`. Seiten: `/party` (erstellen) und `/p/[code]` (beitreten und spielen).
- Die Adresse steht in `NEXT_PUBLIC_CONVEX_URL`. Fehlt sie, nimmt `npm run dev` das lokale Backend (`http://127.0.0.1:3210`); in einem Build zeigen die Online-Seiten dann eine Meldung, alles andere läuft weiter.
- Zum Testen allein: zweiten Spieler in einem privaten Fenster öffnen. Zwei normale Fenster teilen sich den Gast-Token und sind derselbe Spieler.
