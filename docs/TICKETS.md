# Tickets

Status: ⬜ offen · 🔄 in Arbeit · ✅ fertig. Fertig heißt: `npm run lint`, `npm run typecheck` und `npm test` sind grün, `docs/PROGRESS.md` ist aktuell, lokal committet.
Ablauf je Ticket: Subagent (sonnet oder opus, effort medium) liefert erst einen kurzen Plan → Advisor-Review → derselbe Agent setzt um.

## T1 Repo-Gerüst ⬜
npm workspaces (`apps/web`, `packages/quiz-core`, `packages/geo-data`, `packages/quizzes/flags`), TypeScript 6.0.x strict mit gemeinsamer `tsconfig.base.json`, Vite + React + MUI in `apps/web`, Vitest, Prettier, `.gitignore`, `.editorconfig`, `.nvmrc`. Root-Skripte: `dev`, `build`, `lint`, `typecheck`, `test`, `format`. Eine leere Startseite mit Theme und DE/EN-Umschalter (i18next).

## T2 Linting und Regeln ⬜
ESLint 9 flat config: typescript-eslint `strictTypeChecked`, react-hooks, jsx-a11y, `i18next/no-literal-string`, `linterOptions.noInlineConfig: true` + `reportUnusedDisableDirectives: "error"`, `--max-warnings 0`. Grenzen laut `docs/ARCHITECTURE.md` (Logik ohne React/DOM, MUI nur in `ui/`, keine Hex-Farben außerhalb `ui/theme/`, keine Feature-Querimporte), Größenregeln wie Lernplattform, kebab-case-Dateinamen. Test, der die Lint-Konfiguration selbst prüft (keine Lockerung). husky + lint-staged (pre-commit: lint, typecheck, prettier).

## T3 KI-Setup und Hooks ⬜
`CLAUDE.md` (kurz, verweist auf docs), `.claude/settings.json` nur mit Hooks und deny-Regeln. PreToolUse-Sperren: Bash (`--no-verify`, `git commit -n`, `HUSKY=0`, `core.hooksPath`, Lint-/TS-Konfig lockern), Edit/Write (`eslint-disable`, `@ts-ignore`, `@ts-nocheck`, `@ts-expect-error` ohne Begründung, `noInlineConfig: false`). PostToolUse: Lint + Typecheck der geänderten Datei bzw. des Workspaces, Fehler per Exit 2 zurück. Stop: alle Tests. Subagent-Definitionen in `.claude/agents/`. Allowlist und Auto Mode nur als Vorschlag in `docs/AI-SETUP.md`.

## T4 Sperren testen ⬜
Jede Sperre einmal direkt (Skript mit stdin-JSON → Exit 2) und einmal über den echten Tool-Aufruf mit absichtlichem Verstoß. Ergebnisse in `docs/PROGRESS.md`. Erst danach beginnt T5.

## T5 Quiz-Kern und Daten ⬜
`quiz-core`: Modell, Rundenbau mit festem Mix (Standard 40/30/30, konfigurierbar), Antwortarten (4/3/tippen, konfigurierbar), Antwortprüfung (Akzente, Groß/klein, Tippfehler per Damerau-Levenshtein, Aliase), Wertung (500 + bis zu 500 Zeitbonus), Ports. `geo-data`: Länderliste mit Schwierigkeit, Aliase DE/EN/FR, Namen per `Intl.DisplayNames`, Autocomplete-Suche.

## T6 Flaggen-Quiz ⬜
`quizzes/flags` (logic + view mit `flag-icons`), Screens Start, Duell einrichten, Frage (4/3 Optionen, Tippen mit Autocomplete), Ergebnis nach Prototyp, lokal gegen einen Bot über den In-Process-`DuelTransport`.

## T7 Echtzeit-Duell ⬜
Duell-Engine (maßgeblich, Serverzeit) in `quiz-core/duel`, `apps/game-server` mit `ws`, Einladungslink, WebSocket-Adapter. Nur lokal starten, kein Deploy.

## T8 Karten-Quiz ⬜
`quizzes/map` mit `world-atlas` + `d3-geo`, markiertes Land, Namen eintippen.

## Später
Lernmodus (Leitner), Konten (Supabase hinter `IdentityPort`), Rangliste, Blitz-Modus, weitere Quizze, Capacitor.
