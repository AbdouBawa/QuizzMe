# Tickets

Status: ⬜ offen · 🔄 in Arbeit · ✅ fertig. Fertig heißt: `npm run lint`, `npm run typecheck`, `npm test` und `npm run build` sind grün (im Repo-Root, für alle Pakete), `docs/PROGRESS.md` ist aktuell, committet und gepusht (kein Force-Push).
Ablauf je Ticket: Subagent (sonnet oder opus, effort medium) liefert erst einen kurzen Plan → Advisor-Review → derselbe Agent setzt um.

## T1 Repo-Gerüst ✅
Monorepo mit npm workspaces laut `docs/ARCHITECTURE.md` (`apps/*`, `packages/*`, `packages/quizzes/*`), Paketnamen `@quizzme/*`, Pakete als TS-Quellcode, jedes Paket mit README in einem Satz. `apps/web`: Next.js 16 (App Router, `src/`), MUI + `@mui/material-nextjs`, `next-intl` mit `/de` und `/en` und Sprachschalter, Startseite mit „QuizzMe“ und übersetztem Begrüßungstext. `packages/ui`: Theme (Farben aus HANDOVER, Roboto Flex über `next/font` in der App). `packages/backend`: Convex mit Platzhalter-Schema, einer Beispiel-Query, Test mit `convex-test`, `convex/_generated` committet, Skript `backend:dev` (lokal ohne Account, `HOME` in `.local/`). Übrige Pakete (`quiz-core`, `geo-data`, `quizzes/flags`, `quizzes/map`, `config`) nur mit Platzhaltern, Fachlogik kommt in T5. TypeScript 7 für `typecheck`, TS 6.0.3 als `typescript` für Werkzeuge. Vitest, Prettier, `.editorconfig`, `.nvmrc`. Grundlegende ESLint-9-Konfiguration, damit `lint` existiert und grün ist (die vollen Regeln kommen in T2). Skripte im Root: `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `format`, `backend:dev`. `npm run build` läuft ohne Keys und ohne Accounts.

## T2 Linting und Regeln ✅
ESLint 9 flat config: `eslint-config-next` (core-web-vitals, typescript), typescript-eslint `strictTypeChecked`, react-hooks, jsx-a11y, `i18next/no-literal-string`, `linterOptions.noInlineConfig: true` + `reportUnusedDisableDirectives: "error"`, `--max-warnings 0`, `ban-ts-comment`. Paketgrenzen laut `docs/ARCHITECTURE.md` (erlaubte Abhängigkeiten zwischen Paketen, keine Zirkelbezüge, `quiz-core`/`geo-data`/`*/logic` ohne React/Next/MUI/Convex/DOM, Backend nur Logik-Einstiege, MUI nur in `packages/ui`, keine Hex-Farben außerhalb `packages/ui/src/theme/`, keine Feature-Querimporte). oxlint als Vorab-Check mit `eslint-plugin-oxlint`, Größenregeln wie Lernplattform, kebab-case-Dateinamen. Test, der die Lint-Konfiguration selbst prüft (keine Lockerung). husky + lint-staged (pre-commit: lint, typecheck, prettier).

## T3 KI-Setup und Hooks ✅
`CLAUDE.md` (kurz, verweist auf docs), `.claude/settings.json` nur mit Hooks und deny-Regeln. PreToolUse-Sperren: Bash (`--no-verify`, `git commit -n`, `HUSKY=0`, `core.hooksPath`, Lint-/TS-Konfig lockern), Edit/Write (`eslint-disable`, `@ts-ignore`, `@ts-nocheck`, `@ts-expect-error` ohne Begründung, `noInlineConfig: false`). PostToolUse: Lint + Typecheck der geänderten Datei bzw. des Workspaces, Fehler per Exit 2 zurück. Stop: alle Tests. Subagent-Definitionen in `.claude/agents/`. Allowlist und Auto Mode nur als Vorschlag in `docs/AI-SETUP.md`.

## T4 Sperren testen ✅
Jede Sperre einmal direkt (Skript mit stdin-JSON → Exit 2) und einmal über den echten Tool-Aufruf mit absichtlichem Verstoß. Ergebnisse in `docs/PROGRESS.md`. Erst danach beginnt T5.

## T5 Quiz-Kern und Daten ✅
`packages/quiz-core`: Modell, Fragen bauen mit festem Mix (Standard 40/30/30, konfigurierbar), Antwortarten (4/3/tippen, konfigurierbar), Antwortprüfung (Akzente, Groß/klein, Tippfehler per Damerau-Levenshtein, Aliase), Wertung (500 + bis zu 500 Zeitbonus), Ports. `packages/geo-data`: Länderliste mit Schwierigkeit, Aliase DE/EN/FR, Namen per `Intl.DisplayNames`, Autocomplete-Suche.
Umgesetzt mit zwei Abweichungen (ADR-0013): Suche und Prüfung liegen in `quiz-core` (`createNameIndex`), `geo-data` liefert nur Daten. Die Namen stehen als feste Tabellen in `geo-data`, einmalig aus `Intl.DisplayNames` erzeugt.

## T5c Aufräumen ✅
Nutzerauftrag vom 2026-12-22: Platzhalter-Tabelle `examples` und Beispiel-Query weg. Nur ein Duell-Format (10 Fragen à 15 s), keine Wahl 5/10/15 bzw. 10/15/20 s. Spielerzahl 2 als Konstante. Ursache des ESLint-Absturzes in `.claude/worktrees` klären (Vorschlag an den Nutzer). Node-Version gegen `.nvmrc` prüfen. GitHub-Actions-Workflow für Push auf `main` und Pull Requests.

## T6 Flaggen-Quiz ✅
`packages/quizzes/flags` (logic + view mit `flag-icons`), Screens Start, Duell einrichten, Frage (4/6 Optionen, Tippen mit Autocomplete), Ergebnis nach Prototyp, lokal gegen einen Bot.

## T6c Joker ✅
Nutzeridee vom 2026-12-22, zuerst als Hinweis-Knopf mit halben Punkten gebaut, am selben Tag nach Rückmeldung umgebaut. Zwei Joker pro Duell (Vorgabe des Nutzers). Ein Joker kostet 200 Punkte bei richtiger Antwort, jeder gesparte bringt am Ende 100 (Nutzerwunsch vom 2026-12-22, Werte von der KI, ADR-0018). Leicht und Mittel: 50:50, die Hälfte der Antworten fällt weg. Schwer: der Anfangsbuchstabe steht am Eingabefeld. Der Knopf liegt direkt unter den Antworten und zeigt, wie viele Joker übrig sind; „Aufgeben“ sitzt klein oben rechts. Beide Spieler sehen, wer einen Joker gespielt hat (auch der Bot). Logik in `quiz-core/src/hint`, online prüft der Server (`duels.requestHint`, Tabelle `hints`).

## T7 Echtzeit-Duell ✅ (offen: Teilen-Menü, Name und Bild in der Link-Vorschau)
Duell-Zustandsautomat in `packages/quiz-core/src/duel`, Convex-Funktionen in `packages/backend/convex` (Mutations mit Serverzeit, Scheduler schließt Runden zur Deadline, Live-Query nur mit `PublicQuestion`, Lösung erst nach Ende der Runde), Gast-Token statt Convex Auth (ADR-0014), Tests mit `convex-test`, Einladungslink `/d/[code]` mit Open-Graph-Vorschau. Flaggen, Karte und Hauptstädte (Nutzerwunsch vom 2026-12-22, ADR-0019). Revanche gegen denselben Freund ohne neuen Link, auch mit anderem Quiz oder anderer Stufe (Nutzerwunsch vom 2026-12-22, ADR-0020, ADR-0021).

## T8 Karten-Quiz ✅
`packages/quizzes/map` mit `world-atlas` + `d3-geo`, markiertes Land, Namen eintippen.

## T8b Hauptstädte-Quiz ✅
Nutzeridee vom 2026-12-21: `packages/quizzes/capitals`, Land gezeigt, Hauptstadt nennen, de/en/fr mit Aliasen.

## T6b Verwechselbare Antworten ✅
Nutzerwunsch vom 2026-12-21: falsche Antworten aus ähnlichen Flaggen, Nachbarländern, gleichem Kontinent (ADR-0016).

## T9 Arabisch ✅
Nutzerwunsch vom 2026-12-22: Die ganze App ist auf Arabisch spielbar (`/ar`), von rechts nach links, mit arabischer Schrift. Ländernamen und Hauptstädte auf Arabisch, Tippen verzeiht übliche Schreibweisen (mit und ohne „ال“, ة/ه, ى/ي, Vokalzeichen). Offen: Ein Muttersprachler sollte Texte und Namen einmal durchsehen.

## T10 Lernmodus ✅ (offen: Lernstand auf mehreren Geräten, braucht Konten)
Nutzerwunsch vom 2026-12-22: Die App merkt sich, wo der Spieler Fehler macht, erkennt Muster und lässt ihn genau das üben. Eigener Bereich `/learn`, erreichbar über die Karte auf der Startseite und den Knopf „Fehler üben“ im Ergebnis. Fehler aus Bot- und Online-Duellen fließen ein. Übungsrunden mit bis zu 10 Fragen ohne Uhr, direkter Vergleich nach einem Fehler, Wiederholung nach 1, 3 und 7 Tagen (ADR-0017). „Neues lernen“ zeigt Items, die noch nie dran waren.

## T11 Städte-Quiz 🔄 (Prototyp)
Nutzeridee vom 2026-12-22: Auf der Karte ist eine Stadt markiert, der Spieler sagt, welche es ist. Pool: die größten Weltstädte nach Wirtschaft, Tourismus, Einwohnern und Fläche, dazu besonders bekannte Städte eines Landes. Höchstens 5 Städte pro Land, höchstens 120 insgesamt. Prototyp: `docs/prototype/staedte-quiz.html` (nicht in der App). Liste, Regeln und Quellen: `docs/research/staedte-liste.md`. Einbau erst nach dem OK des Nutzers.

## T12 Lobby für mehrere Spieler ⬜ (nach T11)
Nutzerwunsch vom 2026-12-22: Eine Person erstellt eine Lobby, andere treten bei, der Host startet, wann er will. Mindestens eine Person muss drin sein (gelesen als: Host plus eine weitere). Am Ende ein Ranking mit den Punkten aller Spieler. Bauplan mit drei Teil-Tickets (T12a bis T12c) und offenen Fragen: `docs/research/lobby-plan.md`.

## Später (nur Vorschläge, erst nach Rückfrage)
- Konten (Gast wird Konto), Rangliste, Blitz-Modus, weitere Quizze, Capacitor.
- „Schnelles Spiel“: zufälliger Gegner mit gleichem Quiz und gleicher Schwierigkeit (offene Frage).
- Spaß-Effekte aus der Recherche: Farbe und Ton bei der Auflösung, Punkte-Popup, Anzeige „Gegner hat geantwortet“, pulsierender Countdown, Serie (nur Anzeige), Konfetti und Rückblick am Ende, Ergebnis teilen wie bei Wordle.
