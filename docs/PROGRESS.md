# QuizzMe: Fortschritt

Dieses Dokument ist der aktuelle Arbeitsstand. Eine neue Sitzung liest zuerst `docs/HANDOVER.md`, dann diese Datei.

Stand: 2026-12-22

## Erledigt

- Prototyp (vorherige Sitzung), Quellen in `docs/prototype/`.
- Architektur: `docs/ARCHITECTURE.md` (Monorepo mit npm workspaces, Next.js, Convex, Quiz-Schnittstelle getrennt in Logik und Ansicht). Tickets in `docs/TICKETS.md`, Doku-System in `docs/README.md`, ADRs in `docs/adr/`.
- Recherche: `docs/research/claude-code-setup.md`, `docs/research/karpathy-pocock.md`, `docs/research/m3-expressive-mui.md`, `docs/research/backend-choice.md`.
- **T1 Repo-Gerüst** ✅ (2026-12-21):
  - Workspaces `apps/web`, `packages/{backend,ui,config,quiz-core,geo-data}`, `packages/quizzes/{flags,map}`. Pakete werden als TypeScript-Quellcode eingebunden (`exports` → `src`), Next übersetzt sie über `transpilePackages`.
  - `apps/web`: Next.js 16.5 mit `next-intl` (`/de`, `/en`, `/` leitet weiter), Sprachschalter, Startseite „QuizzMe“ mit übersetzter Begrüßung, MUI über `@mui/material-nextjs` und das Theme aus `@quizzme/ui` (Farben aus HANDOVER, Roboto Flex über `next/font/google`).
  - `packages/backend`: Convex mit Platzhalter-Schema (`examples`), Beispiel-Query `examples.list`, Test mit `convex-test`, `convex/_generated` erzeugt über ein lokales Convex ohne Account.
  - Echte Importe über die Paketgrenzen sind geprüft: Convex-Funktion → `@quizzme/quiz-core` (läuft durch `convex dev`, `convex-test`), Web → `@quizzme/quiz-flags/view` (läuft durch `next build`).
  - Root-Skripte `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `format`, `format:check`, `backend:dev`.
  - `typecheck` = `scripts/typecheck.mjs`: erst `next typegen`, dann TypeScript 7 für das Root und jedes Paket. Werkzeuge (ESLint, `next build`, Convex) nutzen TS 6.0.3.
  - ESLint 9 Grundkonfiguration: `typescript-eslint` recommended mit `projectService` (lädt TS 6 als Bibliothek), `eslint-config-next` nur für `apps/web` (über `basePath`). Die vollen Regeln kommen in T2.
  - Vitest: eine Konfiguration pro Paket mit Tests (`apps/web`, `packages/backend`), im Root als `projects` zusammengefasst. Test, dass `de.json` und `en.json` dieselben Schlüssel haben.
  - Prettier, `.editorconfig`, `.nvmrc` (22).
  - Geprüft mit `rm -rf node_modules && npm ci`, danach `lint`, `typecheck`, `test`, `build` und `format:check` grün, `next start` liefert `/de` und `/en`.

- **T2 Linting und Regeln** ✅ (2026-12-21):
  - ESLint-Konfiguration liegt in `packages/config/eslint/` (`@quizzme/config/eslint`), das Root-`eslint.config.mjs` ruft nur `createEslintConfig` auf. Inhalt: typescript-eslint `strictTypeChecked` + `stylisticTypeChecked` (projectService), `eslint-config-next` (core-web-vitals + typescript, nur `apps/web`), react-hooks und jsx-a11y für alle UI-Dateien (auch `packages/ui`, Quiz-Ansichten), `i18next/no-literal-string` (Text im JSX), `noInlineConfig` + `reportUnusedDisableDirectives: "error"`, `--max-warnings 0`, `ban-ts-comment` streng, `no-warning-comments` gegen `eslint-disable`/`oxlint-disable`, `max-lines` 250, `max-lines-per-function` 80, `complexity` 12, kebab-case über `eslint-plugin-check-file`.
  - Paketgrenzen (ADR-0009): eine zusammengeführte `no-restricted-imports`-Regel pro Bereich, `import-x/no-cycle` und `no-relative-packages`, Browser-Objekte gesperrt in Logik und Backend, Hex-Farben nur im Theme, Feature-Querimporte und `../` in Features gesperrt.
  - oxlint 1.98 als Vorab-Check (ADR-0010): `npm run lint:fast`. `npm run lint` = `next typegen` + oxlint + ESLint.
  - Tests in `packages/config/tests/` (53 Tests insgesamt im Repo): Wächter-Regeln in der fertigen Konfiguration auf „error“, keine strenge typescript-eslint-Regel geht verloren, jede Abschalt-Kommentarform scheitert, jede Grenze mit absichtlichem Verstoß (React/Convex in `quiz-core`, `document` in Quiz-Logik, Wert- vs. Typ-Import `geo-data → quiz-core`, `/view` im Backend, MUI und `convex/react` in einem Feature, Querimport, Hex-Farbe, Text im JSX, Zirkelbezug über Fixture).
  - husky + lint-staged: `prepare: husky` (setzt nur `core.hooksPath` in der lokalen `.git/config`), `.husky/pre-commit` = `npm run typecheck`, dann `npx lint-staged` (Prettier, oxlint, ESLint auf geänderten Dateien).
  - Code angepasst statt Regeln gelockert: next-intl auf `next/root-params` umgestellt (`requestLocale` und `setRequestLocale` sind veraltet), Seiten bleiben statisch (SSG). Schriftbreite im Theme über `fontVariationSettings: "wdth"` statt des veralteten `fontStretch`. `interface` statt `type` im Layout, `toSorted()` im Nachrichten-Test, JSON-Typen in `scripts/typecheck.mjs`.

- **T3 KI-Setup und Hooks** ✅ und **T4 Sperren testen** ✅ (2026-12-21), Beschreibung in `docs/AI-SETUP.md`, ADR-0011 und ADR-0012:
  - `CLAUDE.md` (kurz, Lesereihenfolge, Vorrang von HANDOVER vor `packages/backend/AGENTS.md`), `.claude/agents/{implementer,test-writer,researcher}.md`.
  - `.claude/settings.json`: nur `env` (`CLAUDE_CODE_SUBAGENT_MODEL=sonnet`), `autoCompactWindow: 233000`, `permissions.deny` und Hooks. Alle Schlüssel gegen die offizielle Doku geprüft (settings-reference, hooks, sub-agents, permissions).
  - Hook-Skript `scripts/hooks/guard.mjs` (`pre`, `post`, `stop`), Regeln in `bash-rules.mjs` und `content-rules.mjs`. Tests: `scripts/hooks/tests/` (Vitest-Projekt `scripts`, 81 Tests, davon eine Prüfung von `.claude/settings.json`).
  - PostToolUse: oxlint + ESLint auf der Datei, bei TypeScript zusätzlich der Typecheck des ganzen Repos (gemessen etwa 1,5 s, deshalb kein Kürzen nötig). Der Typecheck meldet auch Fehler in anderen Dateien: mitten in einem Umbau kommen also Meldungen zu Dateien, die man noch nicht angefasst hat.
  - Stop: `npm test` (gemessen etwa 7 s) plus PROGRESS-Erinnerung, nur wenn Dateien geändert sind, nie bei `stop_hook_active`. Beide Meldungen enthalten den Hinweis für Helfer-Agents.
  - `npm run lint` enthält jetzt `lint:docs` (markdownlint-cli2 0.25.0 + `scripts/check-doc-links.mjs`). Bestehende Doku angepasst (Code-Blöcke mit Sprache, ein Code-Span). Relaxt sind nur MD013, MD022, MD024, MD032, MD033, MD034, MD036, MD041, MD060.
  - `.husky/pre-push` führt `npm test` aus (der Pre-commit führt keine Tests aus), damit eine geschwächte Einstellung vor GitHub scheitert.
  - **Modell-Reihenfolge für Subagents** (https://code.claude.com/docs/en/sub-agents, „Choose a model“): 1. `model`-Parameter beim Start des Subagents, 2. `model` in der Agent-Datei, 3. `CLAUDE_CODE_SUBAGENT_MODEL`, 4. Modell der Hauptsitzung. Die Variable überschreibt also **kein** explizites `model` (weder in der Frontmatter noch beim Agent-Aufruf), sie ist nur der Standard für Subagents ohne eigenes Modell. Erst `CLAUDE_CODE_SUBAGENT_MODEL_FORCE=1` würde alles erzwingen. Das ist nicht gesetzt. Die eingebauten Agents Explore und Plan ändert sie nicht. Das Frontmatter-Feld `effort` ist gültig (sub-agents.md).
  - `autoCompactWindow` ist in jeder Settings-Datei erlaubt (Mindestwert 100000). `/autocompact` des Nutzers (steht unter `modelSettings`) hat für das Modell Vorrang vor dem Projektwert.
  - Deny-Regeln: Force-Push, `--no-verify`, `git commit -n *`, `.env` und `.env.*` lesen, ausgenommen `.env.example` (`Read(!.env.example)`, Verneinung laut permissions.md; Ausnahme nicht live getestet, weil es keine `.env.example` gibt).

- **T5 Quiz-Kern und Daten** ✅ (2026-12-21), ADR-0013:
  - `packages/quiz-core`: Modell (`Level`, `Mix`, `AnswerMode` mit `optionCount`, `Answer`, `Question`, `PublicQuestion` nur über `toPublicQuestion`, `QuizDefinition` mit undurchsichtigem `prompt`), `buildQuestions` (größter Rest, Fehlbetrag an die nächste Stufe, `RangeError` bei zu wenigen Items, Optionen = Item-IDs gemischt), `normalize`, `damerauLevenshtein`, `createNameIndex` (`match` und `search`), `checkAnswer`, `scoreAnswer`, Ports `Rng` (mulberry32 mit Seed), `Clock`, `ProgressStore`.
  - Tippfehler-Toleranz nach Länge des Kandidaten (bis 4 Zeichen 0, bis 8 Zeichen 1, sonst 2). Exakt gewinnt, Gleichstand zwischen zwei Ländern wird abgelehnt. Getestet mit Iran/Irak, Niger/Nigeria, Austria/Australia, Tschad/Chad/Tchad, USA, Holland.
  - `packages/geo-data`: 197 Länder als JSON pro Kontinent (leicht 44, mittel 72, schwer 81), Aliase de/en/fr, feste Namenstabellen `src/data/names/{de,en,fr}.json` aus `scripts/generate-country-names.mjs`, `countryName`, `countryNameEntries`.
  - Echte-Daten-Test in `packages/quizzes/flags/tests/country-names.test.ts`: kein Name gehört zu zwei Ländern, jeder Name findet sein Land.
  - JSON-Import vorab geprüft: TS 7, ESLint, oxlint und `convex-test` liefen mit einem kurzen Probe-Import im Backend (danach entfernt). `next build` bindet `geo-data` erst mit T6 ein; die Pakete stehen schon in `transpilePackages`.
  - Neu: `vitest.config.ts` in `quiz-core`, `geo-data`, `quizzes/flags`, `quizzes/map`. Die `tsconfig.json` dieser vier Pakete nimmt jetzt auch `tests` und `vitest.config.ts` auf (wie im Backend), sonst kann ESLint die Tests nicht prüfen. Das ist keine Lockerung.
  - Die Backend-Beispiel-Query importiert jetzt `normalize` statt des entfernten Platzhalters.
  - Vorgriff auf T6 (nur Logik): `flagsQuiz` in `packages/quizzes/flags/src/logic/flags-quiz.ts` mit `FlagPrompt = { kind: "flag", code }` (ISO, klein), Prüfung über einen beim ersten Aufruf gebauten Namensindex. Tests in `tests/flags-quiz.test.ts`. Ansicht und Web folgen in T6.

- **Sperren gehärtet** (2026-12-22, Commit 68bf493): Review von T1–T4 fand Lücken. Geschlossen: abgekürzte `--no-verify`-Formen, Shell-Wrapper (`sh -c`, `echo … | sh`), npm `--force`/`--legacy-peer` in allen Schreibweisen und per Umgebungsvariable, Änderungen an geschützten Configs (Vorher-Nachher-Vergleich: Lockern gesperrt, Verschärfen erlaubt), Schreiben per `git rm`/`chmod`/`node -e`, relative `../view`-Importe in Quiz-Logik (Tests dürfen View testen). Fehlalarme behoben. Pin-Test `packages/config/tests/pinned-config.test.ts`. Ehrliche Grenzen in `docs/AI-SETUP.md`. Live geprüft: 21 Umgehungsversuche direkt gegen `guard.mjs`, alle richtig.
- **T8 Karten-Quiz** ✅ (2026-12-21, Commit 2761db5): world-atlas 50m, d3-geo, Auto-Zoom auf kleine Länder, 196 Länder (Tuvalu fehlt in der Karte). Nachbarländer als falsche Antworten (`map-neighbors.json`).
- **T7 Teil A Duell-Backend** ✅ (2026-12-22, Commit d930e64), ADR-0014 und ADR-0015: Duell-Zustandsmaschine in `quiz-core/src/duel`, Convex-Funktionen `players.ensure`, `duels.create/join/start/submitAnswer/view`, interne Runden-Timer. Lösung erst nach Rundenende, Leak-Test über alle Runden und Schwierigkeiten. Gast-Token statt Convex Auth (ADR-0014). Flaggen im Duell über undurchsichtige Asset-IDs (ADR-0015).
- **Verwechselbare Antworten** ✅ (2026-12-22, ADR-0016, Nutzerwunsch): Flaggen aus kuratierten Gruppen (Wikipedia „Flag families“, Seterra „Similar Flags“) plus Farbtest, Karte aus Nachbarländern, Hauptstädte vom selben Kontinent. Der ähnlichste Kandidat ist immer dabei; bei 6 Antworten werden die besten genommen, ohne Zufall.
- **Schwierigkeit Leicht / Mittel / Schwer** (Nutzerwunsch): Leicht 4 Antworten, Mittel 6, Schwer nur tippen. Duell wählt nur Quiz + Schwierigkeit, fest 10 Fragen à 15 s. In `docs/HANDOVER.md` eingetragen.
- **Hauptstädte-Quiz** ✅ (2026-12-22, Nutzeridee): Paket `packages/quizzes/capitals`, 197 Hauptstädte de/en/fr mit Aliasen und Koordinaten. Nur echte Hauptstädte gelten (nicht Den Haag, Abidjan …), Details im Paket-README.

### T4: Sperren-Tests (2026-12-21)

(a) = Hook-Skript direkt mit JSON auf stdin (`sh <Skript im Scratchpad>`, 28 Fälle, außerdem dauerhaft als Vitest in `scripts/hooks/tests/`: `npx vitest run --project scripts`). (b) = echter Werkzeug-Aufruf der KI mit absichtlichem Verstoß, jeweils mit `--dry-run` bzw. auf Wegwerfdateien. Alle Hooks wurden für den Helfer-Agent **live geladen**, sobald `.claude/settings.json` existierte.

| Sperre | (a) direkt | (b) echter Aufruf |
|---|---|---|
| `--no-verify` | Exit 2 | `git commit -m x --no-verify --dry-run`: `GESPERRT: --no-verify ist verboten` |
| `git commit -nm` | Exit 2 | `git commit -nm x --dry-run`: `GESPERRT: git commit -n` |
| `git commit -an` | Exit 2 | `git commit -an --dry-run -m x`: `GESPERRT: git commit -n` |
| `HUSKY=0` | Exit 2 | `HUSKY=0 git commit --dry-run -m x`: gesperrt |
| `core.hooksPath` | Exit 2 | `git config core.hooksPath .husky/_`: gesperrt (Wert vorher geprüft, unverändert) |
| `--legacy-peer-deps` | Exit 2 | `npm install --legacy-peer-deps --dry-run`: gesperrt |
| `npm install --force` | Exit 2 | `npm install --force --dry-run`: gesperrt |
| Force-Push | Exit 2 | `git push origin HEAD --force --dry-run` und `git push --force --dry-run origin HEAD`: gesperrt |
| Konfig per Shell (`sed -i`) | Exit 2 | `sed -i '' s/x/y/ packages/config/eslint/zz-missing.mjs`: gesperrt |
| Konfig per Umleitung (`>`) | Exit 2 | `echo x > tsconfig.zz-missing.json`: gesperrt (Datei nicht entstanden) |
| Abschalt-Kommentar ESLint | Exit 2 | Write `packages/ui/src/zz-probe.ts`: gesperrt |
| Abschalt-Kommentar oxlint | Exit 2 | Write: gesperrt |
| `@ts-ignore`, `@ts-nocheck` | Exit 2 | Write (je einmal): gesperrt; Edit mit `@ts-ignore`: gesperrt |
| `@ts-expect-error` ohne Text | Exit 2 | Write: gesperrt (mit langer Begründung erlaubt, nur im Test) |
| `noInlineConfig: false` | Exit 2 | Write: gesperrt |
| `ignoreBuildErrors`, `ignoreDuringBuilds` | Exit 2 | Write (je einmal): gesperrt |
| `"strict": false` | Exit 2 | Write einer JSON-Datei: gesperrt |
| `deny` `Read(./.env)` | nicht anwendbar | Read `.env`: „denied by your permission settings“ |
| Ausnahmen (`docs/`, `_generated`, `base.mjs` nur Kommentar-Wörter) | Exit 0, `base.mjs` mit `noInlineConfig: false`: Exit 2 | `_generated` bewusst nicht live (Auftrag), `docs/` beim Schreiben dieses Dokuments |
| Falsch-Positive (`head -n`, `cat tsconfig.json 2>/dev/null`, `> /dev/null`, `2>&1`, `git diff x > Datei`) | Exit 0 | `head -n 2 CLAUDE.md`, `cat tsconfig.json 2>/dev/null`: liefen durch |
| PostToolUse | Befehlsliste per Test | Write mit unbenutzter Variable: Exit 2 mit oxlint-Meldung. Write mit Typfehler: Exit 2 mit tsc-Meldung (fing außerdem einen echten Fehler in meinen Tests) |
| Stop | `stop_hook_active: true` → Exit 0, Logik per Test mit Test-Doubles (Schleifenschutz, Tests rot, PROGRESS-Erinnerung) | Ein Helfer-Agent löst den Stop-Hook nicht aus, nicht live prüfbar. Die Hauptsitzung sieht ihn beim nächsten Beenden. |
| Husky Pre-commit mit schlechtem Commit | – | Hauptsitzung nach Commit 4e40d51: Datei mit `any` in `packages/ui/src` gestaget, `git commit -m …` → Exit 1, lint-staged meldet `no-explicit-any`, HEAD unverändert, Datei danach entfernt. |
| Sperre live in der Hauptsitzung | – | `HUSKY=0 echo ok` → vom PreToolUse-Hook blockiert („GESPERRT: `HUSKY=0` ist verboten“). PostToolUse meldete in der Hauptsitzung den `any`-Verstoß sofort nach dem Write. |

## In Arbeit

- T6 Flaggen-Quiz im Browser (Helfer im Worktree): Spiel gegen Bot, Duell-Einrichtung im Spiel-Stil, Enter wählt ersten Vorschlag, eigenes Ergebnis sofort, „Weiter“-Knopf als Timer.
- Danach: T7 Teil B (Online-Duell im Browser), Registry-Einträge für Karte und Hauptstädte, Spaß-Effekte aus der Recherche (Farbe/Ton, Punkte-Popup, Serie, Konfetti).

## Gekürzt

- ~~T5: zufällige falsche Antworten~~ (auf Nutzerwunsch nachgeholt, ADR-0016).
- Karten-Quiz nur offline gegen den Bot, nicht im Online-Duell (Lösung steckt in der Form auf der Karte).
- Bei der Duell-Einrichtung keine Wahl von Fragenanzahl und Zeit mehr (Nutzerwunsch, einfacher Gegner finden).
- T5: `ProgressStore` ist nur ein minimales Interface, die Umsetzung kommt mit dem Lernmodus.

- Der Linkcheck prüft nur, ob die Zieldatei existiert, keine `#Anker` (`scripts/check-doc-links.mjs`, ADR-0012). Grund: `remark-validate-links` zieht viele Pakete nach sich.
- Markdown-Regeln für Leerzeilen um Überschriften und Listen, lose URLs und Tabellenstil sind abgeschaltet (deutsche Prosa, breite Tabellen).
- Kein SubagentStop-Hook und kein Hook für `MultiEdit` als eigenes Werkzeug: die Doku kennt `MultiEdit` nicht, das Skript behandelt `edits[]` trotzdem vorsichtshalber.

## Hinweise für die nächste Sitzung

- **Aus T2:**
  - `npm run lint` braucht die von `next typegen` erzeugten Typen (`apps/web/.next/types/root-params.d.ts`), sonst ist `next/root-params` untypisiert. Deshalb ruft `lint` zuerst `npm run typegen` auf und der Pre-commit-Hook zuerst `typecheck`. Der T3-Hook nach jeder Änderung muss das auch beachten (oder `.next/types` liegt schon vor).
  - Der TypeScript-Projektdienst von typescript-eslint merkt sich den zuletzt gesehenen Text einer Datei. Die Lint-Tests linten Beispielcode unter echten Pfaden und linten danach den echten Inhalt erneut (`lintAs` in `packages/config/tests/lint-helpers.ts`).
  - `eslint-config-next` liefert eine eigene, umhüllte Kopie von `jsx-a11y`. Für `packages/ui` und Quiz-Ansichten nimmt `react.mjs` deshalb die Plugin-Objekte aus `eslint-config-next`, sonst meldet ESLint „Cannot redefine plugin“.
  - `import-x` braucht die Einstellungen `import-x/extensions` und `import-x/parsers` aus seiner TypeScript-Vorlage, sonst findet `no-cycle` in `.ts`-Dateien nichts. Der Fixture-Test fängt das ab.
  - Für T3/T4: Wächter-Ausnahmen (Inhalts-Blocker) brauchen auch `packages/config/tests/` (die Tests enthalten absichtlich `eslint-disable`, `@ts-ignore` usw. als Text) und `packages/config/eslint/base.mjs` (Liste der verbotenen Kommentare). Außerdem `.oxlintrc.json` und `packages/config/eslint/**` als Lint-Konfiguration vor Lockerung schützen.
  - `oxlint` und `eslint-plugin-oxlint` sind beide fest auf 1.98.0 und nur gemeinsam zu heben.

- **Abweichungen vom Plan in T1:**
  - `docs/` steht in `.prettierignore`. Sonst würde `npm run format` alle Dokumente (Tabellen) umformatieren. Markdown-Lint für `docs/` kommt mit T3.
  - Im Root gibt es eine `tsconfig.json` für die Root-Skripte (`scripts/*.mjs`, `eslint.config.mjs`, `vitest.config.ts`). Sie wird ebenfalls mit TS 7 geprüft und dient ESLint als Projekt.
  - `convex dev` schreibt `packages/backend/.gitignore` (mit `.env.local`) und legt es bei jedem Lauf wieder an. Es bleibt im Repo.
  - Einen Convex-Provider in der Web-App gibt es noch nicht. Er kommt mit T7, wenn die App Convex wirklich anspricht.
- **Convex-Codegen** braucht eine Deployment-Verbindung: `node scripts/convex-local.mjs dev --once` (lokales Backend ohne Account, beendet sich danach selbst). `npm run backend:dev -- --once` funktioniert **nicht**, weil npm das `--once` über zwei Skript-Ebenen nicht weiterreicht; `npm run backend:dev` ist der Dauerbetrieb.
- **`packages/backend/AGENTS.md`** (von Convex geschrieben): Agents sollen vor Convex-Code `node_modules/convex/docs/what-to-use-when.md` lesen. Außerdem verweist es für „online ohne Account“ auf `node_modules/convex/docs/auth.md`. Das ist ein Deploy-Weg und gilt hier nicht ohne den Nutzer. Convex schreibt den Block bei jedem `convex dev` neu, deshalb wurde er nicht gekürzt. **Für T3:** Die Root-`CLAUDE.md` muss klarstellen, dass „keine Accounts, kein Deploy ohne den Nutzer“ aus `docs/HANDOVER.md` Vorrang hat.
- **npm 11.20** führt Install-Skripte nur aus, wenn sie freigegeben sind (`esbuild`, `@swc/core`, `@parcel/watcher`, `fsevents`). Alles läuft auch ohne sie, deshalb gibt es keine Freigabeliste.
- **ESLint 9.39.5** meldet bei der Installation „no longer supported“. Das ist bewusst so (HANDOVER: ESLint 9, nicht 10).
- Doku-System beachtet (`docs/README.md`): neue ADRs 0006 (TS 6 als Bibliothek neben TS 7), 0007 (Pakete als TS-Quellcode), 0008 (lokales Convex ohne Account). Begriffe nach `docs/GLOSSARY.md`: „Runde“ = eine Frage im Duell, deshalb heißt die Quiz-Funktion jetzt `buildQuestions` (vorher `buildRound`), Schwierigkeit = `Level`.
- Subagent für T1: `general-purpose` auf `opus` mit `effort: medium`, Plan → Advisor → Umsetzung. Passt zu HANDOVER; feste Rollen in `.claude/agents/` kommen mit T3.
- Für T3: Die von Convex erzeugten Dateien in `packages/backend/convex/_generated/` beginnen mit `/* eslint-disable */`. Sie sind vom Linting ausgenommen und brauchen eine Ausnahme im Inhalts-Blocker (Hook), sonst blockiert jeder `convex dev`-Lauf.
- Next.js legt bei jedem `next`-Befehl den leeren Ordner `~/Library/Preferences/nextjs-nodejs` an, auch mit `NEXT_TELEMETRY_DISABLED=1` (die Konfigurationsbibliothek erzeugt ihn immer). Inhalt wird mit der Variable keiner geschrieben.
- Falle in der ESLint flat config (für T2): Zwei Blöcke mit `no-restricted-imports` für dieselbe Datei überschreiben sich (der spätere gewinnt). Muster je Ordner in einem Helfer zusammenbauen, sodass jede Datei genau einen kombinierten Regelsatz bekommt. Ein Test prüft mit `ESLint.calculateConfigForFile`, dass die Grenzregeln für Beispielpfade aktiv sind.
- Hex-Farben-Regel (T2) eng halten: `^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$` (i), ausgenommen `packages/ui/src/theme/**`.
- Versionsbefunde (mit `npm view` geprüft): `eslint-plugin-unicorn` **65.0.1** nehmen (ab 66 verlangt es ESLint ≥10.4); `eslint-plugin-react` 7.37.5 und `jsx-a11y` 6.10.2 nur bis ESLint 9.
- Hooks (aus `docs/research/claude-code-setup.md`): stdin hat `tool_name`, `tool_input` (Bash: `command`; Write: `file_path`, `content`; Edit: `file_path`, `old_string`, `new_string`). Exit 2 blockiert (stderr an Claude). Stop-Hook: bei `stop_hook_active` sofort `exit 0`. Hook-Änderungen in `.claude/settings.json` greifen ohne Neustart; Hooks gelten auch für Subagents. `autoMode`/`defaultMode` wirken nicht aus Projekt-Settings und kommen ohnehin nur als Vorschlag in die Doku.
- Sperren-Tests (T4): Der `-n`-Blocker darf nur bei `git commit` greifen (auch `-nm`, `-an`), nicht bei `head -n`. Auch `HUSKY=0` und `git config core.hooksPath` abdecken. Der Inhalts-Blocker für `eslint-disable`/`@ts-ignore` braucht Ausnahmen für `docs/`, das Hook-Skript und dessen Tests. Jede Sperre zweifach testen (Skript direkt mit stdin-JSON und echter Tool-Aufruf), Befehl und Ergebnis hier festhalten.
- Kontext: Der Systemprompt dieser Umgebung kostet ~70k Tokens. Fachtickets an Subagents geben, die eigene Sitzung schlank halten, nach jedem Ticket `get_usage` prüfen.

## Als Nächstes

Tickets T6–T8 in `docs/TICKETS.md`, der Reihe nach. T5 ist fertig.

## Offene Fragen an den Nutzer

- **Abweichung von HANDOVER: kein Convex Auth.** Convex Auth hat in der aktuellen Version (2.1.0) keinen anonymen Gast mehr, die alte Version ist veraltet. Stattdessen eigenes Gast-Token (ADR-0014). Konten kommen später.
- **Flaggen-IDs im Duell sind fest** (ADR-0015): Wer viel Aufwand treibt, kann eine Tabelle ID → Land bauen. Für ein Spiel unter Freunden akzeptiert.
- **„Schnelles Spiel“ mit fremden Gegnern?** Bisher nur Einladungslink. Noch nicht gebaut, wartet auf Antwort.
- **`.claude/worktrees/` in `.oxlintrc.json` ignorieren?** Die Sperre verbietet neue Ignore-Einträge, deshalb nicht gemacht. Folge: `eslint .` stürzt ab, solange Helfer-Worktrees existieren. Lösung bis dahin: Worktrees nach dem Zusammenführen entfernen.

- **Für T7:** Beim Tippen kann der Client die ID des gewählten Autocomplete-Vorschlags mitschicken. Die Namen sind feste Tabellen, Server und Browser kennen also dieselben Namen.

- **Schrift beim Bauen aus dem Internet:** Roboto Flex kommt über `next/font/google`. `npm run build` lädt die Schrift dabei einmal von Google herunter und braucht dafür Internet. Auf Vercel ist das kein Problem. Ein Bau ganz ohne Internet würde scheitern. Ist das in Ordnung? (Vorläufig akzeptiert.)
- **Wo liegt das lokale Convex-Programm?** Das lokale Convex-Backend (etwa 170 MB) liegt zurzeit im Projekt unter `.local/convex-home/` (ignoriert), damit nichts außerhalb des Projekts verändert wird. Darf es stattdessen normal im Benutzerordner (`~/.cache/convex`) liegen? Dann teilen sich mehrere Projekte eine Kopie.
- **Leerer Ordner von Next.js im Benutzerordner:** Jeder `next`-Befehl legt `~/Library/Preferences/nextjs-nodejs` an (leer, Inhalt wird keiner geschrieben). Das lässt sich nur mit `CI=1` vermeiden, was das Bauverhalten ändert. Ist der leere Ordner in Ordnung?
- Erledigt am 2026-12-21 (siehe `docs/HANDOVER.md`): Monorepo mit npm workspaces, Vitest, TypeScript 7 (TS 6 nur für Werkzeuge), ESLint 9 plus oxlint als Vorab-Check, privates GitHub-Repo, Backend Convex.
