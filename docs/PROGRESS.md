# QuizzMe: Fortschritt

Dieses Dokument ist der aktuelle Arbeitsstand. Eine neue Sitzung liest zuerst `docs/HANDOVER.md`, dann diese Datei.

Stand: 2026-12-21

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

## In Arbeit

- Nichts. Nächstes Ticket: T3 (KI-Setup und Hooks).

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

Tickets T2–T8 in `docs/TICKETS.md`, der Reihe nach. T5 beginnt erst, wenn T4 (alle Sperren getestet) fertig ist.

## Offene Fragen an den Nutzer

- **Schrift beim Bauen aus dem Internet:** Roboto Flex kommt über `next/font/google`. `npm run build` lädt die Schrift dabei einmal von Google herunter und braucht dafür Internet. Auf Vercel ist das kein Problem. Ein Bau ganz ohne Internet würde scheitern. Ist das in Ordnung? (Vorläufig akzeptiert.)
- **Wo liegt das lokale Convex-Programm?** Das lokale Convex-Backend (etwa 170 MB) liegt zurzeit im Projekt unter `.local/convex-home/` (ignoriert), damit nichts außerhalb des Projekts verändert wird. Darf es stattdessen normal im Benutzerordner (`~/.cache/convex`) liegen? Dann teilen sich mehrere Projekte eine Kopie.
- **Leerer Ordner von Next.js im Benutzerordner:** Jeder `next`-Befehl legt `~/Library/Preferences/nextjs-nodejs` an (leer, Inhalt wird keiner geschrieben). Das lässt sich nur mit `CI=1` vermeiden, was das Bauverhalten ändert. Ist der leere Ordner in Ordnung?
- Erledigt am 2026-12-21 (siehe `docs/HANDOVER.md`): Monorepo mit npm workspaces, Vitest, TypeScript 7 (TS 6 nur für Werkzeuge), ESLint 9 plus oxlint als Vorab-Check, privates GitHub-Repo, Backend Convex.
