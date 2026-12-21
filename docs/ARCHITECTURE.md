# QuizzMe: Architektur

Stand: 2026-12-21. Grundlage: `docs/HANDOVER.md`. Was hier als **vorläufig** markiert ist, hat der Nutzer noch nicht freigegeben (siehe `docs/PROGRESS.md`, „Offene Fragen“).

## Das Wichtigste in fünf Sätzen

1. QuizzMe ist **eine normale Web-App** (Vite + React + TypeScript). Für das Handy wird sie als PWA installierbar, später packt Capacitor genau diesen Build als iOS- und Android-App ein. Es gibt also keinen Mobile-Code, nur Web-Code, der auf kleinen Bildschirmen gut funktioniert.
2. Die **Spiellogik** (Fragen bauen, Antworten prüfen, Punkte zählen) liegt in Paketen **ohne React und ohne Browser-APIs**. Dieselbe Logik läuft im Browser (Lernmodus, lokales Duell) und später auf dem Duell-Server.
3. **Jedes Quiz ist ein Baustein** (Flaggen, Karte, …) mit einem Logik-Teil und einem Ansicht-Teil. Ein neues Quiz ist ein neuer Ordner, der eine feste Schnittstelle erfüllt.
4. **Konten, Speicherung und Echtzeit stehen hinter Interfaces** („Ports“). Heute gibt es nur lokale Adapter (Browser-Speicher, Duell im selben Prozess). Supabase und ein WebSocket-Server kommen später als weitere Adapter dazu, ohne dass sich Features ändern.
5. Die Regeln dafür prüft der Linter. Wer eine Grenze verletzt, bekommt sofort eine Fehlermeldung, die sagt, was stattdessen zu tun ist.

## Was „mobile“ hier für einen Web-Entwickler bedeutet

| Begriff | Was es ist | Was wir dafür tun |
|---|---|---|
| PWA | Eine Website mit Manifest (Name, Icon, Farben) und Service Worker (Offline-Cache). Der Browser bietet „Zum Startbildschirm hinzufügen“ an. | `vite-plugin-pwa` erzeugt beides beim Build. |
| Capacitor (später) | Ein dünner nativer Rahmen, der unseren `dist/`-Ordner in einer WebView anzeigt und Zugriff auf Handy-Funktionen gibt. | Nichts, solange wir nur Web-APIs nutzen. Später `npx cap add ios/android`. |
| Safe Area | Notch und Home-Leiste verdecken Ränder. | `env(safe-area-inset-*)` im Layout, `viewport-fit=cover`. |
| Touch | Kein Hover, Finger statt Maus. | Ziele mindestens 48 px, nichts hängt an `:hover`. |
| Bildschirmhöhe | `100vh` springt auf Handys, wenn die Adressleiste ein- und ausfährt. | `100dvh` verwenden. |
| Tastatur | Die Bildschirmtastatur verdeckt Eingabefelder (Tippen bei „schwer“). | Eingabefeld oben halten, `visualViewport` beachten. |

## Ordnerstruktur

```
QuizzMe/
  apps/
    web/                          die App (Vite + React + MUI), wird zur PWA
      src/
        app/                      Start: Router, Provider (Theme, Sprache, Adapter), eine kurze Datei pro Route
        features/                 fachliche Bereiche, je ein Ordner (wie in der Lernplattform)
          home/                   Startseite
          duel-setup/             Duell einrichten, Einladungslink
          duel/                   laufendes Duell (nutzt die Quiz-Ansichten)
          result/                 Ergebnis
          learn/                  Lernmodus (verteilte Wiederholung)
          settings/               Einstellungen, Sprache
        ui/                       DIE eine Wrapper-Schicht über MUI: Expressive-Formen, Pillen-Buttons
          theme/                  M3-Expressive-Theme: Farben, Formen, Schrift, Bewegung
        i18n/                     i18next-Setup, de.json, en.json (alle Texte)
        adapters/                 lokale Adapter für die Ports (Browser-Speicher, Gast-Identität, lokales Duell)
      tests/                      Tests der App
    game-server/                  (Ticket „Duell“, später) Node + WebSocket, nutzt quiz-core
  packages/
    quiz-core/                    reine Logik, kein React, kein DOM
      src/
        model/                    Typen: Item, Schwierigkeit, Frage, Antwortart, Mix
        round/                    Runde bauen (fester Mix, z. B. 40/30/30), Antwortoptionen ziehen
        answer/                   Antwort prüfen: Akzente, Groß/klein, kleine Tippfehler, Aliase
        scoring/                  500 Punkte + bis zu 500 Zeitbonus
        duel/                     Duell-Engine (Zustandsautomat, maßgeblich) und Nachrichten-Protokoll
        learn/                    verteilte Wiederholung (Leitner-Boxen)
        ports/                    Interfaces: Auth, Fortschritt speichern, Duell-Verbindung, Uhr
      tests/
    geo-data/                     Länderliste (ISO-Codes, Kontinent, Schwierigkeit), Aliase, Namen per Intl.DisplayNames
    quizzes/
      flags/
        src/logic/                Logik-Teil: QuizDefinition (kein React)
        src/view/                 Ansicht-Teil: React-Komponente für die Frage (Flaggenbild)
      map/                        (Ticket „Karte“) gleiche Aufteilung, Karte aus Natural Earth
  docs/                           Übergabe, Fortschritt, Architektur, Tickets, Recherche
  .claude/                        Claude-Code-Setup: Hooks, deny-Regeln, Agents
  scripts/                        eigene Hook-Skripte (Lint-Sperren, Lint nach Änderung)
```

### Wohin kommt eine neue Datei?

Der Reihe nach prüfen, die erste passende Antwort gilt:

1. Ist es Spiellogik ohne Bildschirm (Regeln, Punkte, Prüfen)? → `packages/quiz-core/`.
2. Gehört es zu genau einem Quiz? → `packages/quizzes/<quiz>/` (`logic/` oder `view/`).
3. Sind es Länderdaten? → `packages/geo-data/`.
4. Gehört es zu genau einem Bereich der App? → `apps/web/src/features/<bereich>/`.
5. Ist es ein Baustein, den mehrere Bereiche brauchen und der wie Material aussieht? → `apps/web/src/ui/`.
6. Speichert oder verbindet es etwas (Browser-Speicher, Server)? → `apps/web/src/adapters/`.
7. Ist es eine Seite hinter einer Adresse? → `apps/web/src/app/routes/`, möglichst kurz.
8. Passt nichts: den Nutzer fragen, keine neue Struktur erfinden.

## Die Quiz-Schnittstelle

Die vorläufige Schnittstelle aus dem HANDOVER mischt Logik (`buildRound`, `check`) mit Ansicht (`QuestionView`). Der Server braucht nur die Logik und darf React nie laden. Darum wird sie in zwei Teile getrennt:

```ts
// packages/quiz-core: Logik, läuft im Browser UND auf dem Server
interface QuizDefinition<TItem extends QuizItem = QuizItem> {
  id: string                                       // "flags", "map", …
  items: readonly TItem[]                          // alle Länder mit Schwierigkeit
  answerMode(level: Difficulty): AnswerMode        // leicht: 4 Optionen, mittel: 3, schwer: tippen
  buildRound(config: RoundConfig, rng: Rng): Question[]
  check(question: Question, answer: Answer, locale: string): boolean
}

// packages/quizzes/<quiz>/src/view: Ansicht, nur im Browser
interface QuizView {
  quizId: string
  Prompt: ComponentType<{ question: PublicQuestion }>   // z. B. das Flaggenbild
}
```

- `Question` enthält die richtige Antwort, `PublicQuestion` nicht. Im Duell bekommt der Client nur `PublicQuestion`. So kann niemand die Lösung vorab im Netzwerk-Tab lesen.
- Quiz (Inhalt) und Modus (Duell, Lernen, später Blitz und Tagesquiz) sind getrennt: Ein Modus arbeitet mit jeder `QuizDefinition`.
- Der Zufall (`Rng`) und die Uhr (`Clock`) werden hineingegeben. Dadurch sind Tests wiederholbar und der Server kann sie selbst kontrollieren.

## Ports und Adapter

| Port (Interface, in `quiz-core/ports`) | Heute (lokal) | Später (vorläufig) |
|---|---|---|
| `IdentityPort`: Gast oder Konto, Name | Gast-ID im `localStorage` | Supabase anonyme Auth, später echtes Konto |
| `ProgressStore`: Lernstand, Fehler aus Duellen | `localStorage` | Supabase Postgres |
| `DuelTransport`: Duell beitreten, Nachrichten senden und empfangen | Duell im selben Prozess gegen einen Bot | WebSocket zum Node-Server |
| `Clock`: aktuelle Zeit | `performance.now()` bzw. Testuhr | Serveruhr |

Features kennen nur die Ports. Welcher Adapter benutzt wird, entscheidet `apps/web/src/app/` an genau einer Stelle.

## Sprachen

- Alle Texte der Oberfläche stehen in `apps/web/src/i18n/de.json` und `en.json`. Ein Test prüft, dass beide Dateien dieselben Schlüssel haben.
- Der Linter verbietet Text direkt im JSX (`i18next/no-literal-string`), damit nichts unübersetzt bleibt.
- Ländernamen kommen aus `Intl.DisplayNames` (CLDR, im Browser und in Node eingebaut). Die Alias-Liste in `geo-data` ergänzt Namen wie „USA“, „Holland“, „Tchad“.

## Technik und Versionen (vorläufig)

| Teil | Wahl | Begründung |
|---|---|---|
| Paketverwaltung | **npm workspaces** | pnpm ist auf dem Rechner nicht installiert, und eine globale Installation würde außerhalb des Repos etwas ändern. npm kann Workspaces ebenfalls; die Lernplattform nutzt auch npm. Wechsel zu pnpm ist später einfach. |
| Sprache | TypeScript **6.0.x**, `strict` | TypeScript 7 ist erschienen, aber `typescript-eslint` unterstützt nur bis `<6.1`. Ohne typescript-eslint gäbe es keine typbasierten Lint-Regeln. |
| Linter | **ESLint 9** (flat config) + typescript-eslint `strictTypeChecked` | `linterOptions.noInlineConfig` schaltet `eslint-disable`-Kommentare technisch ab (HANDOVER-Regel). ESLint 10 geht noch nicht, weil `eslint-plugin-react` und `eslint-plugin-jsx-a11y` nur bis ESLint 9 freigegeben sind; mit `--legacy-peer-deps` zu installieren wäre eine Lockerung. |
| Tests | **Vitest** | Gleiche API wie Jest, läuft aber direkt mit Vites Konfiguration, ESM und TypeScript. Die Lernplattform braucht für Jest `--experimental-vm-modules` und SWC. |
| UI | MUI mit eigenem M3-Expressive-Theme | HANDOVER. Abdeckung siehe `docs/research/m3-expressive-mui.md`. |
| Sprache der UI | i18next + react-i18next | Verbreitet, typisierte Schlüssel, Pluralregeln. |
| Routing | react-router | Wie in der Lernplattform. |
| Flaggen | `flag-icons` (MIT) | SVGs aller Länder, offline verfügbar. |
| Karte | `world-atlas` (Natural Earth) + `d3-geo` | Ländergrenzen ohne Kartendienst und ohne Key. |
| Duell-Server | Node + `ws` | Maßgeblicher Server: wählt Fragen, misst Zeit, vergibt Punkte. |
| Qualität | Prettier, husky + lint-staged, Claude-Code-Hooks | Wie in der Lernplattform, plus Sperren gegen das Umgehen. |

## Vergleich mit der Lernplattform

| Thema | Lernplattform | QuizzMe | Warum anders |
|---|---|---|---|
| Aufbau | eine App (`src/`) | Monorepo: `apps/` + `packages/` | Spiellogik muss in Browser und Server laufen. |
| Feature-Ordner | `src/features/<funktion>/` (Bulletproof React) | gleich, in `apps/web/src/features/` | Bewährt, der Nutzer kennt es. |
| Datenzugriff | Supabase direkt in `<feature>-api.ts` | Ports + Adapter, heute nur lokal | Supabase ist noch nicht freigegeben; Features bleiben unabhängig davon. |
| UI-Bibliothek | shadcn/ui + Tailwind + Radix | MUI mit eigenem Theme | Vorgabe M3 Expressive; MUI ist die Material-Bibliothek. |
| Eigenbau-Sperre | `react/forbid-elements`, Radix nur über `components/ui` | MUI nur über `apps/web/src/ui`, keine Inline-Farben | Gleiches Prinzip: eine freigegebene Schicht. |
| Linter | oxlint (schnell, TS 7) | ESLint 9 + typescript-eslint | `noInlineConfig` ist Pflicht; oxlint kann Inline-Kommentare nicht abschalten (Stand der Prüfung). |
| Tests | Jest in `tests/<feature>/` | Vitest in `<workspace>/tests/` | Siehe oben. Ordner-Konvention übernommen. |
| Texte | Deutsch in `<funktion>-texts.ts` | i18next, `de.json` + `en.json` | Zwei Sprachen sind Pflicht. |
| Größenregeln | 250 Zeilen/Datei, 80/Funktion, Komplexität 12 | gleich | Bewährt. |
| Claude-Hooks | Lint der geänderten Datei nach Edit/Write | dazu Typecheck, PreToolUse-Sperren, Tests vor „fertig“ | Arbeitsregeln im HANDOVER. |

## Grenzen, die der Linter prüft

- `packages/quiz-core`, `packages/geo-data` und alle `quizzes/*/src/logic` importieren kein React, kein MUI und keine Browser-Globals.
- `@mui/*` darf nur in `apps/web/src/ui/` importiert werden. Features nutzen die Bausteine aus `ui/`.
- Farben nur aus dem Theme: keine Hex-Farben außerhalb von `ui/theme/`.
- Features importieren keine anderen Features; gemeinsam Genutztes wandert in `ui/`, `adapters/` oder ein Paket.
- Kein Text direkt im JSX, Dateinamen in kebab-case, Größen- und Komplexitätsgrenzen wie in der Lernplattform.
