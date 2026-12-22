# QuizzMe: Architektur

Stand: 2026-12-21, nach den Entscheidungen des Nutzers: Monorepo mit npm workspaces, Next.js, Convex als Backend, TypeScript 7, Vitest, ESLint 9 plus oxlint. Grundlage ist `docs/HANDOVER.md`.

## Das Wichtigste in sieben Sätzen

1. QuizzMe ist ein **Monorepo** (npm workspaces): eine Next.js-App in `apps/web`, das Convex-Backend in `packages/backend` und kleine Pakete für Logik, Daten, Quizze und Oberfläche unter `packages/`.
2. Die App läuft im Browser, ist als PWA installierbar und wird später mit Capacitor als iOS- und Android-App verpackt. Es gibt nur Web-Code, der auf kleinen Bildschirmen gut funktioniert.
3. **Convex ist das Backend**: Datenbank, Server-Funktionen, Live-Abfragen, Zeitplaner (Scheduler) und Anmeldung (Convex Auth, Gast zuerst). Es gibt **keinen eigenen Spielserver** und keine Route Handlers fürs Duell.
4. Im Duell ist **der Server maßgeblich**: Convex-Mutations bauen die Fragen des Duells, messen die Zeit mit der Serveruhr, prüfen Antworten und vergeben Punkte. Der Scheduler schließt jede Runde (eine Frage im Duell, siehe `docs/GLOSSARY.md`) pünktlich. Die Lösung verlässt den Server erst nach dem Ende der Runde.
5. Die **Spiellogik** liegt in `packages/quiz-core` **ohne React, ohne Browser-APIs und ohne Convex**. Dieselbe Logik läuft in Convex (Duell) und im Browser (Lernmodus).
6. **Jedes Quiz ist ein eigenes Paket** (`packages/quizzes/flags`, `…/map`) mit zwei getrennten Einstiegen: Logik (für Server und Browser) und Ansicht (nur Browser).
7. **Deploy ist einfach:** `git push` → Vercel baut `apps/web` und ruft dabei `npx convex deploy` auf. Das passiert erst mit dem Nutzer; bis dahin läuft alles lokal ohne Account.

## Ordnerstruktur

```text
QuizzMe/
  package.json                  npm workspaces: apps/*, packages/*, packages/quizzes/*; Skripte für alle Pakete
  apps/
    web/                        @quizzme/web: Next.js 16 (App Router). Vercel-Root-Directory.
      src/
        app/[locale]/           /de/…, /en/…: nur Routing und Layouts, Inhalt kommt aus features/
          page.tsx              Startseite
          duel/new/page.tsx     Duell einrichten
          d/[code]/page.tsx     Einladungslink + Duell (mit Open-Graph-Vorschau)
          party/ und p/[code]/  Lobby für mehrere: erstellen, beitreten, spielen (ADR-0023)
          learn/…               Lernmodus
        app/manifest.ts         PWA-Manifest
        features/               fachliche Bereiche der Oberfläche, je ein Ordner
          home/  duel-setup/  duel/  result/  learn/  settings/
        quiz/                   Quiz-Bausteine für Duell und Lernen: Registry, Antwortfelder, Bild eines Items
        progress/               Lernstand im Browser: speichern, lesen, Runden aus Duellen eintragen (ADR-0017)
        convex/                 Convex-Client und Provider (die einzige Stelle, die die Convex-URL kennt)
        i18n/                   next-intl: routing.ts, request.ts, navigation.ts
        proxy.ts                Sprachwahl beim ersten Besuch (Next 16: „Proxy“, früher Middleware)
      messages/                 de.json, en.json, ar.json (alle Texte der Oberfläche)
      tests/                    Vitest für die App
  packages/
    backend/                    @quizzme/backend: Convex
      convex/
        schema.ts               Tabellen: duels, rounds, answers, hints, players, progress, …
        duels.ts                öffentliche Queries und Mutations fürs Duell
        rounds.ts               interne Funktionen: Runde starten, Runde schließen (Scheduler)
        party/                  Lobby für 2 bis 8 Spieler: eigene Tabellen und Funktionen (ADR-0023)
        auth.ts                 Convex Auth (anonymer Gast, später Konto)
        _generated/             von Convex erzeugt, wird committet
      tests/                    Vitest mit convex-test (läuft ohne Backend-Prozess)
    quiz-core/                  @quizzme/quiz-core: reine Logik
      src/
        model/                  Typen: Item, Schwierigkeit, Frage, öffentliche Frage, Antwortart, Mix
        questions/              Fragen fürs Duell bauen (fester Mix, z. B. 40/30/30), Antwortoptionen ziehen
        answer/                 Antwort prüfen und Autocomplete: Normalisieren, Tippfehler (Damerau-Levenshtein), Namensindex (ADR-0013)
        scoring/                500 Punkte + bis zu 500 Zeitbonus
        duel/                   Duell-Zustandsautomat (Phasen, Deadlines) als reine Funktionen
        party/                  Regeln der Lobby: Spielerzahl, wer mitspielt, wer abwesend ist, Plätze
        learn/                  Lernmodus: Leitner-Boxen, Auswahl der Fragen, Verwechslungen, Übungsrunde
        ports/                  Interfaces: Rng, Clock
    geo-data/                   @quizzme/geo-data: Länder (ISO, Kontinent, Schwierigkeit), Aliase, Namenstabellen de/en/fr/ar (ADR-0013)
    quizzes/
      flags/                    @quizzme/quiz-flags: src/logic (QuizDefinition) und src/view (React, Flaggenbild)
      map/                      @quizzme/quiz-map: gleiche Aufteilung (Ticket „Karte“)
      cities/                   @quizzme/quiz-cities: gleiche Aufteilung, 120 Städte als Punkte auf der Weltkarte
    ui/                         @quizzme/ui: DIE eine Wrapper-Schicht über MUI
      src/theme/                M3-Expressive-Theme: Farben, Formen, Schrift, Bewegung
      src/components/           Expressive-Formen, Pillen-Buttons, …
    config/                     @quizzme/config: geteilte tsconfig und die ESLint-Konfiguration (eslint/), Tests der Lint-Regeln (tests/)
  docs/                         Übergabe, Fortschritt, Architektur, Tickets, Recherche
  scripts/                      typecheck.mjs (TS 7 für alle Pakete), convex-local.mjs (lokales Convex ohne Account); später Hook-Skripte
  .claude/                      Claude-Code-Setup
  eslint.config.mjs, vitest.config.ts, tsconfig.json   Root: ruft die ESLint-Konfiguration aus @quizzme/config auf, Vitest-Projekte, Typprüfung der Root-Skripte
  .oxlintrc.json                oxlint-Regeln und die gemeinsame Ignore-Liste beider Linter
  .husky/pre-commit             Typecheck + lint-staged vor jedem Commit
  .local/                       (ignoriert) lokale Laufzeitdaten, z. B. das lokale Convex-Backend
```

Jedes Paket hat eine `README.md` mit einem Satz: was hineingehört. Paketnamen beginnen mit `@quizzme/`.

### Wohin kommt eine neue Datei?

Der Reihe nach prüfen, die erste passende Antwort gilt:

1. Spiellogik ohne Bildschirm und ohne Speicher (Regeln, Punkte, Prüfen)? → `packages/quiz-core`.
2. Gehört es zu genau einem Quiz? → `packages/quizzes/<quiz>/src/logic` oder `src/view`.
3. Länderdaten? → `packages/geo-data`.
4. Speichert es etwas, läuft es auf dem Server oder muss der Server es entscheiden? → `packages/backend/convex`.
5. Gehört es zu genau einem Bereich der Oberfläche? → `apps/web/src/features/<bereich>/`.
6. Ein Material-Baustein, den mehrere Bereiche brauchen, oder Theme? → `packages/ui`.
7. Eine Adresse (Seite)? → `apps/web/src/app/`, möglichst kurz, Inhalt kommt aus `features/`.
8. Passt nichts: kein neues Paket erfinden, sondern in `docs/PROGRESS.md` unter „Offene Fragen“ vermerken.

### Wie die Pakete zusammenhängen

```text
apps/web ──► ui, quizzes/*/view, quizzes/*/logic, quiz-core, geo-data, backend (nur die erzeugten API-Typen)
backend  ──► quizzes/*/logic, quiz-core, geo-data
quizzes/*/view  ──► ui, quiz-core (nur Typen wie PublicQuestion)
quizzes/*/logic ──► quiz-core, geo-data
geo-data ──► quiz-core (nur Typen)
quiz-core ──► nichts
ui, config ──► nichts aus dem Projekt
```

- Pfeile zeigen nur in eine Richtung, Zirkelbezüge sind verboten.
- Pakete werden **als TypeScript-Quellcode** eingebunden: `exports` in der `package.json` zeigt auf `src/…`. Es gibt keinen eigenen Build-Schritt pro Paket. Next übersetzt sie über `transpilePackages`, Convex bündelt sie selbst (esbuild), Vitest liest sie direkt.
- Quiz-Pakete haben zwei Einstiege: `@quizzme/quiz-flags` (Logik) und `@quizzme/quiz-flags/view` (React). Das Backend importiert nur den Logik-Einstieg und zieht damit nie React mit.

## Die Quiz-Schnittstelle

Begriffe wie in `docs/GLOSSARY.md`: Eine **Runde** ist eine Frage im Duell (Start, Deadline, Antworten, Punkte).

Logik und Ansicht sind getrennt, weil der Server nur die Logik braucht und die Lösung nie zum Client darf.

```ts
// packages/quiz-core: Logik, läuft in Convex und im Browser (Stand T5)
interface QuizDefinition<TItem extends QuizItem = QuizItem, TPrompt = unknown> {
  id: string                                         // "flags", "map", …
  items: readonly TItem[]                            // alle Länder mit Schwierigkeit
  prompt(item: TItem, rng: Rng): TPrompt             // undurchsichtige Nutzlast, z. B. die Flagge
  buildQuestions(config: QuestionConfig, rng: Rng): Question<TPrompt>[]  // meist über buildQuestions() aus quiz-core
  check(question: Question<TPrompt>, answer: Answer, locale: string): boolean  // meist über checkAnswer()
  itemName(id: string, locale: string): string       // Anzeigename, z. B. für den Joker
}
// QuestionConfig = { count, mix (z. B. 40/30/30), answerModes (pro Stufe: choice mit optionCount oder type) }
// Question = { index, itemId, level, mode, prompt, options (Item-IDs, gemischt, oder null) }
// PublicQuestion = Question ohne itemId, entsteht nur über toPublicQuestion()
// Answer = { kind: "choice", itemId } | { kind: "text", text }

// packages/quizzes/<quiz>/src/view: Ansicht, nur im Browser
interface QuizView {
  quizId: string
  Prompt: ComponentType<{ question: PublicQuestion }>   // z. B. das Flaggenbild
}
```

- `Question` enthält die richtige Antwort, `PublicQuestion` nicht. Im Duell bekommt der Client nur `PublicQuestion`, die Lösung erst nach dem Ende der Runde.
- Quiz (Inhalt) und Modus (Duell, Lernen, später Blitz und Tagesquiz) sind getrennt: Ein Modus arbeitet mit jeder `QuizDefinition`.
- Zufall (`Rng`) und Uhr (`Clock`) werden hineingegeben: Tests sind wiederholbar, im Duell bestimmt der Server die Zeit.

## Das Duell mit Convex

```text
Spieler A ─┐   useQuery (live)      ┌──────────── Convex ─────────────────────────┐
           ├──────────────────────► │ Queries: öffentliche Sicht aufs Duell        │
Spieler B ─┘   useMutation          │ Mutations: anlegen, beitreten, antworten     │
               ───────────────────► │ Scheduler: schließt die Frage zur Deadline   │
                                    │ Datenbank: duels, rounds, answers            │
                                    └─────────────────────────────────────────────┘
```

1. **Anlegen:** A ruft die Mutation `duels.create` auf. Der Server baut mit `quiz-core` alle Fragen des Duells aus einem geheimen Startwert (Seed), speichert Startwert und Lösung je Runde und gibt einen Code zurück (`/d/K7P2`).
2. **Beitreten:** B öffnet den Link und ruft `duels.join` auf. Sind beide da, setzt der Server Startzeit und Deadline der ersten Runde (`Date.now()` in einer Mutation ist die Serverzeit) und plant mit `ctx.scheduler.runAt(deadline, internal.rounds.close, …)` das Ende.
3. **Live-Ansicht:** Beide Clients hängen an einer Query `duels.view`. Sie gibt nur `PublicQuestion` zurück und aktualisiert sich bei jeder Änderung von selbst. Es gibt kein Polling und keinen eigenen Realtime-Kanal.
4. **Antworten:** `duels.answer` prüft mit `check`, misst die Zeit mit der Serveruhr und vergibt 500 Punkte plus bis zu 500 Zeitbonus (mit Joker 200 weniger). Antworten nach der Deadline zählen nicht.
5. **Schließen:** Eine Runde schließt, wenn beide geantwortet haben (sofort in der Mutation) oder wenn der Scheduler zur Deadline läuft. Mutations laufen transaktional, deshalb kann eine Runde nicht doppelt geschlossen werden. Erst eine geschlossene Runde zeigt in `duels.view` Lösung und Punkte. Danach startet die nächste Runde.

**Joker (im Code `hint`):** `duels.requestHint` erzeugt den Joker (`Hint` aus `quiz-core/src/hint`) auf dem Server und speichert ihn in der Tabelle `hints`. Er geht nur in der offenen Runde, vor der eigenen Antwort und höchstens zweimal pro Duell und Spieler (`HINTS_PER_DUEL`). Er nimmt einer richtigen Antwort 200 Punkte, jeder gesparte bringt am Ende 100 (ADR-0018). Der Bonus steht als `hintBonus` getrennt von `score` in der Antwort des Servers, damit der Punktestand nicht schon vor dem Ergebnis springt. Der Gegner sieht nur, dass ein Joker gespielt wurde.

**Spielstand gegen den Bot:** Er liegt im Browser (`sessionStorage`) und wird beim Neuladen nachgerechnet (`recheck-progress.ts`): Punkte, richtig/falsch und Bot-Antworten zählen nur, wenn sie zum Seed passen, die Startzeit bleibt stehen. Ganz fälschungssicher ist ein Spiel im Browser nie. Online entscheidet allein der Server.

**Sicherheitsregel:** Keine öffentliche Query gibt eine Lösung oder `Question` einer offenen Runde zurück. Jede öffentliche Funktion prüft selbst, wer aufruft und ob er zum Duell gehört (bei Bedarf mit `convex-helpers`). Rechenintensive oder geheime Schritte laufen als `internal`-Funktionen.

Der Zustandsautomat (Phasen, Deadlines, wann schließt eine Runde) ist eine reine Funktion in `quiz-core/src/duel` und wird ohne Convex getestet. Die Convex-Funktionen werden mit `convex-test` und Vitest getestet, ebenfalls ohne laufendes Backend.

## Was die Interfaces („Ports“) jetzt noch abdecken

Convex übernimmt Speichern, Live-Updates und die Serverzeit. Eigene Interfaces bleiben nur dort, wo es echte Alternativen gibt:

| Port (in `quiz-core/src/ports`) | Wofür | Umsetzungen |
|---|---|---|
| `Rng` | Zufall beim Bauen der Fragen | Server: aus einem Seed pro Duell; Tests: fester Seed |
| `Clock` | aktuelle Zeit für die reine Logik | Convex-Mutation: `Date.now()` (Serverzeit); Tests: Testuhr |

Der Lernstand hat keinen Port: Er liegt nur im `localStorage` (`apps/web/src/progress`). Ein Interface lohnt sich erst, wenn mit den Konten eine zweite Umsetzung kommt (ADR-0017).

Gäste bekommen ein eigenes Gast-Token (ADR-0014), weil Convex Auth 2.1 keinen anonymen Gast mehr kennt. Konten kommen später.

## Lokal arbeiten ohne Account

- **Tests** (Logik und Convex-Funktionen) laufen ganz ohne Backend: Vitest plus `convex-test`.
- **Lokales Convex-Backend:** `CONVEX_AGENT_MODE=anonymous npx convex dev` startet ein lokales Backend ohne Account (geprüft mit Convex 1.52 am 2026-12-21: Port 3210, schreibt `.env.local` mit `CONVEX_URL`). Es lädt ein Programm von etwa 170 MB nach `~/.cache/convex`. Weil nichts außerhalb des Projekts geändert werden darf, setzt das Skript `npm run backend:dev` dafür `HOME` auf den ignorierten Ordner `.local/convex-home/`. Ob das Programm stattdessen normal im Benutzerordner liegen darf, entscheidet der Nutzer (Offene Frage in `docs/PROGRESS.md`).
- **`npm run build` braucht keine Keys:** Der Ordner `convex/_generated` wird committet. Die Web-App liest die Convex-URL nur im Convex-Provider. Fehlt sie beim Build, bricht der Build nicht ab.
- Achtung: `convex dev` legt im Paketordner `CLAUDE.md` und `AGENTS.md` mit Convex-Hinweisen an. Sie bleiben in `packages/backend` und verweisen auf die Convex-Doku in `node_modules`. `convex dev` schreibt dort außerdem `.gitignore` (mit `.env.local`), `.env.local` (lokale URL) und den Ordner `.convex/` (lokale Daten). Beide sind ignoriert; `convex dev` legt die Dateien bei jedem Lauf wieder an.
- Stand T12: Nur `/invite`, `/d/[code]`, `/party` und `/p/[code]` sprechen Convex an, über `apps/web/src/convex/`. Das Spiel gegen den Bot läuft ganz im Browser.
- Die Schrift Roboto Flex kommt über `next/font/google`. `next build` lädt sie beim Bauen einmal herunter, braucht dafür also Internet (Vercel hat das).

## Deploy (später, nur mit dem Nutzer)

- Schritte für den Nutzer: `docs/DEPLOY.md`. Vercel hat als Root Directory `apps/web`; `apps/web/vercel.json` startet `scripts/vercel-build.mjs`, das erst `npx convex deploy` ausführt und dann die Web-App mit der richtigen Convex-URL baut. Ohne `CONVEX_DEPLOY_KEY` baut es nur die Web-App.
- Convex-Account, Projekt und `CONVEX_DEPLOY_KEY` legt der Nutzer selbst an.
- Einladungslinks `/d/[code]` bekommen serverseitig eine Open-Graph-Vorschau (`generateMetadata`). Stand T7: allgemeiner Text ohne Abfrage. Name des Gastgebers (per `fetchQuery`) und eigenes Bild fehlen noch.

## Was „mobile“ hier für einen Web-Entwickler bedeutet

| Begriff | Was es ist | Was wir dafür tun |
|---|---|---|
| PWA | Website mit Manifest (Name, Icon, Farben) und Service Worker (Offline-Cache). Der Browser bietet „Zum Startbildschirm hinzufügen“ an. | `apps/web/src/app/manifest.ts` (Next eingebaut), Service Worker später mit Serwist. |
| Capacitor (später) | Dünner nativer Rahmen, der eine WebView zeigt und Handy-Funktionen anbietet. | Entweder `server.url` auf die deployte Seite oder statischer Export des Client-Teils. **Risiko:** Apple lehnt reine Web-Hüllen manchmal ab (Richtlinie 4.2). Abhilfe: native Extras wie Push-Nachrichten und Haptik. |
| Safe Area | Notch und Home-Leiste verdecken Ränder. | `env(safe-area-inset-*)`, `viewportFit: 'cover'` im `viewport`-Export. |
| Touch | Kein Hover, Finger statt Maus. | Ziele mindestens 48 px, nichts hängt an `:hover`. |
| Bildschirmhöhe | `100vh` springt, wenn die Adressleiste ein- und ausfährt. | `100dvh`. |
| Tastatur | Die Bildschirmtastatur verdeckt Eingabefelder (Tippen bei „schwer“). | Eingabefeld oben halten, `visualViewport` beachten. |

## Sprachen

- Alle Texte der Oberfläche stehen in `apps/web/messages/` (`de.json`, `en.json`, `ar.json`). Ein Test prüft, dass alle dieselben Schlüssel und Platzhalter haben.
- Routen: `/de/…`, `/en/…` und `/ar/…` (`next-intl`; die Datei `apps/web/src/proxy.ts` wählt die Sprache beim ersten Besuch. Next.js 16 nennt die frühere „Middleware“ jetzt „Proxy“). Der Sprachschalter oben auf der Startseite wechselt die Route.
- **Arabisch** läuft von rechts nach links: `directionOf` (`i18n/routing.ts`) setzt `<html dir>`, `QuizzMeThemeProvider` in `packages/ui` spiegelt alle Styles (`@mui/stylis-plugin-rtl`). Im Code deshalb normal `left`/`ml` schreiben, aber nie mit `translateX(-50%)` zentrieren, das wird nicht gespiegelt. Arabische Buchstaben kommen aus der Schrift Cairo, alles andere aus Roboto Flex.
- Arabische Antworten: „ال“, Vokalzeichen, ة/ه und ى/ي sind egal (`quiz-core/src/answer`). Der Joker-Buchstabe lässt „ال“ weg.
- Der Linter verbietet Text direkt im JSX, damit nichts unübersetzt bleibt.
- Ländernamen stehen als feste Tabellen in `geo-data` (`src/data/names/{de,en,fr,ar}.json`), einmalig aus `Intl.DisplayNames` erzeugt (`scripts/generate-country-names.mjs`) und von Hand nachgebessert. So zeigen und akzeptieren Server und alle Browser dieselben Namen (ADR-0013). Die Alias-Liste in `geo-data` ergänzt „USA“, „Holland“, „Elfenbeinküste“ usw.

## Technik und Versionen

Mit `npm view` geprüft am 2026-12-21.

| Teil | Wahl | Begründung |
|---|---|---|
| Repo | Monorepo mit **npm workspaces** | Entscheidung des Nutzers. Kein pnpm, kein Turborepo: npm reicht für diese Größe. |
| Framework | Next.js 16.5 (App Router), React 19.3 | Entscheidung des Nutzers: einfacher Deploy, Open-Graph-Vorschau. |
| Backend | **Convex** 1.52, Convex Auth 2.1, `convex-helpers`, Tests mit `convex-test` | Entscheidung des Nutzers. Live-Abfragen, transaktionale Mutations und Scheduler passen genau zum Duell. |
| Sprache | **TypeScript 7.1** (Go-Compiler) für `npm run typecheck`, `strict` | Entscheidung des Nutzers: das neueste TypeScript. |
| Zweites TypeScript | **TypeScript 6.0.3 unter dem Namen `typescript`**, TS 7 als npm-Alias `typescript-7` | `typescript-eslint` 8.76 und `eslint-config-next` 16.5 verlangen `typescript <6.1`, und das Paket `typescript@7` bietet die alte Programmier-Schnittstelle nicht mehr an. Werkzeuge, die TypeScript als Bibliothek laden (ESLint, die Typprüfung in `next build`, `convex codegen`), bekommen deshalb TS 6. Das Typecheck-Skript `scripts/typecheck.mjs` ruft TS 7 ausdrücklich auf: erst `next typegen` für `apps/web` (erzeugt `next-env.d.ts` und die Routen-Typen, ohne zu bauen), dann `tsc -p` für das Root und jedes Paket mit `tsconfig.json`. Alle Pakete erben von `packages/config/tsconfig.base.json` (nur Optionen, die TS 6 und TS 7 beide kennen: kein `baseUrl`, `moduleResolution: bundler`, `types` ausdrücklich). `npm install` läuft damit ohne `--legacy-peer-deps` (geprüft). Sobald `typescript-eslint` TS 7 unterstützt, fällt TS 6 weg. |
| Linter | **ESLint 9** (flat config, bewusst nicht 10) + typescript-eslint `strictTypeChecked` + `eslint-config-next`; **oxlint** als schneller Vorab-Check mit `eslint-plugin-oxlint` | ESLint ist der Schiedsrichter, weil nur er `linterOptions.noInlineConfig` kennt. ESLint 10 geht noch nicht, weil `eslint-plugin-react`, `jsx-a11y` und `unicorn` ≥66 noch nicht freigegeben sind. oxlint macht den Hook nach jeder Änderung schnell. Wird die Kombination zu kompliziert, bleibt nur ESLint 9 (dann in PROGRESS begründen). Umsetzung (T2): Die Regeln liegen in `packages/config/eslint/` (`@quizzme/config/eslint`), das Root-`eslint.config.mjs` ruft nur `createEslintConfig` auf. `npm run lint` = `next typegen` (Routen- und `next/root-params`-Typen) + oxlint + ESLint; `npm run lint:fast` = nur oxlint. Siehe ADR-0009 (Grenzen) und ADR-0010 (oxlint). |
| Tests | **Vitest** | Entscheidung des Nutzers. ESM und TypeScript ohne Zusatz, eine Konfiguration pro Paket. |
| UI | MUI 9 + `@mui/material-nextjs` | HANDOVER. Abdeckung von M3 Expressive: `docs/research/m3-expressive-mui.md`. |
| Sprachen | `next-intl` 4 | Routing `/de`, `/en`, `/ar`, Server- und Client-Komponenten. |
| Flaggen | `flag-icons` (MIT) | SVGs aller Länder, offline. |
| Karte | `world-atlas` (Natural Earth) + `d3-geo` | Grenzen ohne Kartendienst und ohne Key. |
| Node | 22 oder neuer (`.nvmrc`) | Convex verlangt Node ≥ 22. |
| Qualität | Prettier, husky + lint-staged, Claude-Code-Hooks | Plus Sperren gegen das Umgehen (HANDOVER). Pre-commit: `npm run typecheck`, dann lint-staged (Prettier, oxlint, ESLint auf den geänderten Dateien). |

## Grenzen, die der Linter prüft

- `quiz-core`, `geo-data` und `quizzes/*/src/logic` importieren kein React, kein MUI, kein Next, kein Convex und keine Browser-Globals.
- Die Pfeile oben sind die einzigen erlaubten Paketabhängigkeiten. Ein Paket importiert ein anderes nur über dessen Namen (`@quizzme/…`), nie über relative Pfade nach `../../packages`.
- `packages/backend` importiert nur Logik-Einstiege (z. B. `@quizzme/quiz-flags`, nie `/view`).
- Die Web-App spricht Convex nur über die erzeugte `api` und den Provider in `apps/web/src/convex/` an.
- `@mui/*` nur in `packages/ui` (und der MUI-Integration im Root-Layout von `apps/web`). Features nutzen die Bausteine aus `@quizzme/ui`.
- Farben nur aus dem Theme: keine Hex-Farben außerhalb von `packages/ui/src/theme/`.
- Features importieren keine anderen Features.
- Kein Text direkt im JSX, Dateinamen in kebab-case (außer Next- und Convex-Konventionen wie `page.tsx` und `_generated`), Größen- und Komplexitätsgrenzen wie in der Lernplattform.
- Innerhalb eines Features nur `./` für Nachbardateien, sonst der `@/`-Alias (keine relativen Importe nach oben).

Umsetzung (T2, ADR-0009): eine zusammengeführte Import-Sperre pro Bereich (`packages/config/eslint/boundaries.mjs`), `import-x` für Zirkelbezüge und relative Pfade in andere Pakete, `no-restricted-globals` für Browser-Objekte, `no-restricted-syntax` für Hex-Farben, `eslint-plugin-check-file` für Dateinamen, `eslint-plugin-i18next` für Text im JSX. Größen: 250 Zeilen pro Datei, 80 pro Funktion (ohne Leer- und Kommentarzeilen), Komplexität 12. Keine Inline-Abschaltung (`noInlineConfig`), Kommentare wie `eslint-disable`/`oxlint-disable` sind selbst Fehler, `@ts-ignore`/`@ts-nocheck` verboten, `@ts-expect-error` nur mit Begründung. `packages/config/tests/` prüft das mit absichtlichen Verstößen.

## Fallen beim Arbeiten

Aus T1–T7 gesammelt (früher in `docs/PROGRESS.md`):

- `npm run lint` braucht die Typen von `next typegen` (`next/root-params`). Deshalb ruft `lint` zuerst `typegen` auf, der Pre-commit zuerst `typecheck`.
- Convex-Codegen: `node scripts/convex-local.mjs dev --once` (lokal, ohne Account). `npm run backend:dev -- --once` reicht `--once` nicht durch.
- `convex dev` schreibt `packages/backend/{AGENTS.md,CLAUDE.md,.gitignore}` bei jedem Lauf neu. `_generated` beginnt mit `/* eslint-disable */` und ist deshalb von Lint und Inhalts-Sperre ausgenommen.
- ESLint flat config: Zwei Blöcke mit `no-restricted-imports` für dieselbe Datei überschreiben sich. Deshalb baut `boundaries.mjs` pro Bereich eine zusammengeführte Regel.
- `eslint-config-next` bringt eine eigene Kopie von `jsx-a11y` mit. `react.mjs` nimmt die Plugin-Objekte daraus, sonst „Cannot redefine plugin“.
- `import-x/no-cycle` braucht `import-x/extensions` und `import-x/parsers`, sonst findet es in `.ts` nichts.
- Der typescript-eslint-Projektdienst merkt sich den letzten Text einer Datei. Lint-Tests linten deshalb danach den echten Inhalt erneut (`lintAs`).
- `oxlint` und `eslint-plugin-oxlint` nur gemeinsam heben. `eslint-plugin-unicorn` bleibt auf 65 (66 verlangt ESLint 10).
- Helfer-Worktrees unter `.claude/worktrees/` werden von `eslint .` mitgeprüft (Absturz bei mehreren). Nach dem Zusammenführen entfernen.
- npm 11 führt Install-Skripte nur nach Freigabe aus. Alles läuft auch ohne, deshalb gibt es keine Freigabeliste.

## Vergleich mit der Lernplattform

| Thema | Lernplattform | QuizzMe | Warum anders |
|---|---|---|---|
| Repo | eine App | Monorepo mit npm workspaces | Entscheidung des Nutzers, klare Paketgrenzen. |
| Framework | Vite + React (SPA) | Next.js App Router | Einfacher Deploy, Open-Graph-Vorschau. |
| Backend | Supabase direkt in `<feature>-api.ts` | Convex in eigenem Paket | Entscheidung des Nutzers; Live-Abfragen und Scheduler fürs Duell. |
| Feature-Ordner | `src/features/<funktion>/` (Bulletproof React) | gleich, in `apps/web` | Bewährt, der Nutzer kennt es. |
| UI-Bibliothek | shadcn/ui + Tailwind + Radix | MUI mit eigenem Theme | Vorgabe M3 Expressive. |
| Eigenbau-Sperre | Radix nur über `components/ui` | MUI nur über `@quizzme/ui`, keine Hex-Farben außerhalb des Themes | Gleiches Prinzip: eine freigegebene Schicht. |
| Linter | oxlint (TS 7) | ESLint 9 als Schiedsrichter + oxlint als Vorab-Check (ADR-0010) | `noInlineConfig` ist Pflicht und geht nur mit ESLint. |
| TypeScript | 7 | 7 für den Typecheck, 6 nur als Bibliothek fürs Linting | Siehe Tabelle oben. |
| Tests | Jest in `tests/<feature>/` | Vitest in `tests/` je Paket | Entscheidung des Nutzers, Ordner-Konvention übernommen. |
| Texte | Deutsch in `<funktion>-texts.ts` | `messages/de.json` + `en.json` | Zwei Sprachen sind Pflicht. |
| Größenregeln | 250 Zeilen/Datei, 80/Funktion, Komplexität 12 | gleich | Bewährt. |
| Claude-Hooks | Lint der geänderten Datei nach Edit/Write | dazu Typecheck, PreToolUse-Sperren, Tests vor „fertig“ | Arbeitsregeln im HANDOVER. |
