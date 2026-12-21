# Tickets

Status: ⬜ offen · 🔄 in Arbeit · ✅ fertig. Fertig heißt: `npm run lint`, `npm run typecheck` und `npm test` sind grün, `docs/PROGRESS.md` ist aktuell, lokal committet.
Ablauf je Ticket: Subagent (sonnet oder opus, effort medium) liefert erst einen kurzen Plan → Advisor-Review → derselbe Agent setzt um.

## T1 Repo-Gerüst ⬜
Eine Next.js-16-App im Repo-Root (App Router, `src/`), TypeScript 6.0.x strict, MUI + `@mui/material-nextjs`, `next-intl` mit `/de` und `/en` und Sprachschalter, Theme in `src/ui/theme/` (Farben aus HANDOVER, Roboto Flex über `next/font`), Vitest, Prettier, `.gitignore`, `.editorconfig`, `.nvmrc`. Skripte: `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `format`. Startseite mit „QuizzMe“ und übersetztem Begrüßungstext. Ordner laut `docs/ARCHITECTURE.md` (nur mit Platzhaltern, Fachlogik kommt in T5). `npm run build` muss ohne Keys und ohne Accounts laufen (Vercel-tauglich).

## T2 Linting und Regeln ⬜
ESLint 9 flat config: `eslint-config-next` (core-web-vitals, typescript), typescript-eslint `strictTypeChecked`, react-hooks, jsx-a11y, `i18next/no-literal-string`, `linterOptions.noInlineConfig: true` + `reportUnusedDisableDirectives: "error"`, `--max-warnings 0`, `ban-ts-comment`. Grenzen laut `docs/ARCHITECTURE.md` (core/geo/logic ohne React/Next/MUI/DOM, `server/` nur auf dem Server, MUI nur in `ui/`, keine Hex-Farben außerhalb `ui/theme/`, keine Feature-Querimporte), Größenregeln wie Lernplattform, kebab-case-Dateinamen. Test, der die Lint-Konfiguration selbst prüft (keine Lockerung). husky + lint-staged (pre-commit: lint, typecheck, prettier).

## T3 KI-Setup und Hooks ⬜
`CLAUDE.md` (kurz, verweist auf docs), `.claude/settings.json` nur mit Hooks und deny-Regeln. PreToolUse-Sperren: Bash (`--no-verify`, `git commit -n`, `HUSKY=0`, `core.hooksPath`, Lint-/TS-Konfig lockern), Edit/Write (`eslint-disable`, `@ts-ignore`, `@ts-nocheck`, `@ts-expect-error` ohne Begründung, `noInlineConfig: false`). PostToolUse: Lint + Typecheck der geänderten Datei bzw. des Workspaces, Fehler per Exit 2 zurück. Stop: alle Tests. Subagent-Definitionen in `.claude/agents/`. Allowlist und Auto Mode nur als Vorschlag in `docs/AI-SETUP.md`.

## T4 Sperren testen ⬜
Jede Sperre einmal direkt (Skript mit stdin-JSON → Exit 2) und einmal über den echten Tool-Aufruf mit absichtlichem Verstoß. Ergebnisse in `docs/PROGRESS.md`. Erst danach beginnt T5.

## T5 Quiz-Kern und Daten ⬜
`src/core`: Modell, Rundenbau mit festem Mix (Standard 40/30/30, konfigurierbar), Antwortarten (4/3/tippen, konfigurierbar), Antwortprüfung (Akzente, Groß/klein, Tippfehler per Damerau-Levenshtein, Aliase), Wertung (500 + bis zu 500 Zeitbonus), Ports. `src/geo`: Länderliste mit Schwierigkeit, Aliase DE/EN/FR, Namen per `Intl.DisplayNames`, Autocomplete-Suche.

## T6 Flaggen-Quiz ⬜
`src/quizzes/flags` (logic + view mit `flag-icons`), Screens Start, Duell einrichten, Frage (4/3 Optionen, Tippen mit Autocomplete), Ergebnis nach Prototyp, lokal gegen einen Bot über die lokalen Adapter.

## T7 Echtzeit-Duell ⬜
Duell-Zustandsautomat in `src/core/duel`, Duell-Service in `src/server/duel` (Route Handlers maßgeblich, Serverzeit, Lösung erst nach Rundenende), lokale Adapter (In-Memory-Store, SSE als Realtime-Ersatz), Einladungslink `/d/[code]` mit Open-Graph-Vorschau, Supabase-Adapter nur als Code ohne Keys. Kein Deploy.

## T8 Karten-Quiz ⬜
`src/quizzes/map` mit `world-atlas` + `d3-geo`, markiertes Land, Namen eintippen.

## Später
Lernmodus (Leitner), Konten (Supabase hinter `IdentityPort`), Rangliste, Blitz-Modus, weitere Quizze, Capacitor.
