# ADR-0002: Monorepo mit npm workspaces

- **Status:** angenommen
- **Datum:** 2026-12-21
- **Entschieden von:** Nutzer

## Kontext
Die Quizze sollen austauschbare Bausteine sein, und die Spiellogik muss sauber vom UI getrennt bleiben.

## Entscheidung
Ein Repo mit `apps/web` und `packages/*` (quiz-core, quizzes/*, geo-data, ui, config). npm workspaces, kein pnpm.

## Alternativen
Eine einzige App im Root. Verworfen: Der Nutzer will immer ein Monorepo.

## Folgen
Paketgrenzen prüft der Linter. Auf Vercel ist `apps/web` das Root Directory. Jedes Paket bekommt eine kurze README.
