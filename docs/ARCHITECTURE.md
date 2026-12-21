# QuizzMe: Architektur

Stand: 2026-12-21, nach der Umstellung auf Next.js. Grundlage: `docs/HANDOVER.md`. Was als **vorläufig** markiert ist (Supabase, Realtime-Ansatz), hat der Nutzer noch nicht freigegeben (siehe `docs/PROGRESS.md`, „Offene Fragen“).

## Das Wichtigste in sechs Sätzen

1. QuizzMe ist **eine Next.js-App** (App Router, TypeScript, MUI). Sie läuft im Browser, ist als PWA installierbar und wird später mit Capacitor als iOS- und Android-App verpackt. Es gibt keinen Mobile-Code, nur Web-Code, der auf kleinen Bildschirmen gut funktioniert.
2. **Deploy ist einfach:** ein Repo, eine App, `git push` → Vercel. Dazu kommt später Supabase (Auth, Postgres, Realtime). Es gibt **keinen eigenen Spielserver**.
3. Der **Server-Teil von Next** (Route Handlers, Server Actions) ist im Duell maßgeblich: Er baut die Runde, misst die Zeit, prüft Antworten und vergibt Punkte. Die Lösung verlässt den Server erst nach Rundenende.
4. Die **Spiellogik** (Fragen bauen, Antworten prüfen, Punkte zählen) liegt in `src/core/` **ohne React und ohne Browser-APIs**. Dieselbe Logik läuft im Server-Teil (Duell) und im Browser (Lernmodus).
5. **Jedes Quiz ist ein Baustein** (Flaggen, Karte, …) mit einem Logik- und einem Ansicht-Teil. Ein neues Quiz ist ein neuer Ordner, der eine feste Schnittstelle erfüllt.
6. **Konten, Speicherung und Echtzeit stehen hinter Interfaces** („Ports“). Heute gibt es lokale Adapter (In-Memory, lokaler Realtime-Ersatz), sodass alles ohne Account und ohne Docker läuft. Supabase kommt als weiterer Adapter dazu, ohne dass sich Features ändern.

## Warum Next.js statt Vite (Entscheidung des Nutzers)

| Thema | Vite (vorher) | Next.js (jetzt) |
|---|---|---|
| Server-Logik fürs Duell | eigener Node-Server nötig (dritter Dienst) | Route Handlers im selben Projekt, auf Vercel als Funktionen |
| Deploy | Static Hosting + Spielserver + Supabase | Vercel + Supabase, beide per git push |
| Einladungslink `/d/K7P2` | Vorschau in WhatsApp nur mit Extra-Server | serverseitige Open-Graph-Karte (`generateMetadata`, `opengraph-image`) |
| Sprachen | i18next im Client | `next-intl` mit Routen `/de`, `/en`, auch serverseitig gerendert |
| Capacitor | packt den statischen `dist/`-Ordner | lädt die deployte Seite oder einen statischen Export des Client-Teils (siehe unten) |

## Was „mobile“ hier für einen Web-Entwickler bedeutet

| Begriff | Was es ist | Was wir dafür tun |
|---|---|---|
| PWA | Website mit Manifest (Name, Icon, Farben) und Service Worker (Offline-Cache). Der Browser bietet „Zum Startbildschirm hinzufügen“ an. | `src/app/manifest.ts` (Next eingebaut), Service Worker später mit Serwist. |
| Capacitor (später) | Dünner nativer Rahmen, der eine WebView zeigt und Handy-Funktionen anbietet. | Entweder `server.url` auf die deployte Seite oder statischer Export des Client-Teils. **Risiko:** Apple lehnt reine Web-Hüllen manchmal ab (Richtlinie 4.2). Abhilfe: native Extras wie Push-Nachrichten und Haptik. |
| Safe Area | Notch und Home-Leiste verdecken Ränder. | `env(safe-area-inset-*)`, `viewportFit: 'cover'` im `viewport`-Export. |
| Touch | Kein Hover, Finger statt Maus. | Ziele mindestens 48 px, nichts hängt an `:hover`. |
| Bildschirmhöhe | `100vh` springt, wenn die Adressleiste ein- und ausfährt. | `100dvh`. |
| Tastatur | Die Bildschirmtastatur verdeckt Eingabefelder (Tippen bei „schwer“). | Eingabefeld oben halten, `visualViewport` beachten. |

## Ordnerstruktur

Eine App im Repo-Root, damit Vercel sie ohne Monorepo-Einstellungen findet. Die Grenzen, die früher Pakete gezogen hätten, zieht jetzt der Linter.

```
QuizzMe/
  src/
    app/                          Next App Router: nur Routing, Layouts, Route Handlers
      [locale]/                   /de/…, /en/…
        page.tsx                  Startseite
        duel/new/page.tsx         Duell einrichten
        d/[code]/page.tsx         Einladungslink + Duell (mit Open-Graph-Vorschau)
        learn/…                   Lernmodus
      api/duel/…                  Route Handlers: Duell anlegen, beitreten, antworten, Status
      manifest.ts                 PWA-Manifest
    features/                     fachliche Bereiche der Oberfläche, je ein Ordner (wie Lernplattform)
      home/  duel-setup/  duel/  result/  learn/  settings/
    server/                       nur auf dem Server: Duell-Service, Adapter-Auswahl (import 'server-only')
      duel/                       Anwendungslogik: Runde starten, Antwort werten, Runde schließen
      adapters/                   lokale Adapter (In-Memory-Store, lokaler Realtime-Ersatz), später Supabase
    core/                         reine Logik, kein React, kein DOM, kein Next
      model/                      Typen: Item, Schwierigkeit, Frage, öffentliche Frage, Antwortart, Mix
      round/                      Runde bauen (fester Mix, z. B. 40/30/30), Antwortoptionen ziehen
      answer/                     Antwort prüfen: Akzente, Groß/klein, Tippfehler, Aliase
      scoring/                    500 Punkte + bis zu 500 Zeitbonus
      duel/                       Duell-Zustandsautomat (Phasen, Deadlines) als reine Funktionen
      learn/                      verteilte Wiederholung (Leitner-Boxen)
      ports/                      Interfaces: Identity, DuelStore, Realtime, ProgressStore, Clock
    geo/                          Länderliste (ISO-Codes, Kontinent, Schwierigkeit), Aliase, Namen per Intl.DisplayNames
    quizzes/
      flags/logic/                QuizDefinition (kein React)
      flags/view/                 React-Ansicht der Frage (Flaggenbild)
      map/…                       (Ticket „Karte“) gleiche Aufteilung
    ui/                           DIE eine Wrapper-Schicht über MUI: Expressive-Formen, Pillen-Buttons
      theme/                      M3-Expressive-Theme: Farben, Formen, Schrift, Bewegung
    i18n/                         next-intl: routing.ts, request.ts, Navigation
  messages/                       de.json, en.json (alle Texte der Oberfläche)
  tests/                          Vitest, gespiegelt nach src/ (tests/core/…, tests/server/…)
  docs/                           Übergabe, Fortschritt, Architektur, Tickets, Recherche
  .claude/  scripts/              Claude-Code-Setup und Hook-Skripte
```

### Wohin kommt eine neue Datei?

Der Reihe nach prüfen, die erste passende Antwort gilt:

1. Spiellogik ohne Bildschirm und ohne Speicher (Regeln, Punkte, Prüfen)? → `src/core/`.
2. Gehört es zu genau einem Quiz? → `src/quizzes/<quiz>/logic/` oder `view/`.
3. Länderdaten? → `src/geo/`.
4. Läuft es nur auf dem Server, speichert oder sendet es etwas? → `src/server/`.
5. Gehört es zu genau einem Bereich der Oberfläche? → `src/features/<bereich>/`.
6. Ein Material-Baustein, den mehrere Bereiche brauchen? → `src/ui/`.
7. Eine Adresse (Seite oder API)? → `src/app/`, möglichst kurz, Inhalt kommt aus `features/` bzw. `server/`.
8. Passt nichts: den Nutzer fragen, keine neue Struktur erfinden.

## Die Quiz-Schnittstelle

Logik und Ansicht sind getrennt, weil der Server nur die Logik braucht und die Lösung nie an den Client schicken darf.

```ts
// src/core: Logik, läuft auf dem Server und im Browser
interface QuizDefinition<TItem extends QuizItem = QuizItem> {
  id: string                                       // "flags", "map", …
  items: readonly TItem[]                          // alle Länder mit Schwierigkeit
  answerMode(level: Difficulty): AnswerMode        // leicht: 4 Optionen, mittel: 3, schwer: tippen (konfigurierbar)
  buildRound(config: RoundConfig, rng: Rng): Question[]
  check(question: Question, answer: Answer, locale: string): boolean
}

// src/quizzes/<quiz>/view: Ansicht, nur im Browser
interface QuizView {
  quizId: string
  Prompt: ComponentType<{ question: PublicQuestion }>   // z. B. das Flaggenbild
}
```

- `Question` enthält die richtige Antwort, `PublicQuestion` nicht. Im Duell bekommt der Client nur `PublicQuestion`, die Lösung erst nach Rundenende.
- Quiz (Inhalt) und Modus (Duell, Lernen, später Blitz und Tagesquiz) sind getrennt: Ein Modus arbeitet mit jeder `QuizDefinition`.
- Zufall (`Rng`) und Uhr (`Clock`) werden hineingegeben: Tests sind wiederholbar, der Server bestimmt die Zeit.

## Das Duell ohne eigenen Server

```
Spieler A ─┐                         ┌─ DuelStore (lokal: In-Memory · später: Supabase Postgres)
           ├─ POST /api/duel/…  ──►  Duell-Service (src/server/duel) ──┤
Spieler B ─┘        ▲                                                  └─ Realtime (lokal: SSE-Ersatz · später: Supabase Broadcast)
                    └──────── Frage beim Rundenstart, Ergebnis bei Rundenende ◄────┘
```

1. **Anlegen:** A erstellt ein Duell. Der Server baut die ganze Runde (Fragen mit Lösung), speichert sie und gibt einen Code zurück (`/d/K7P2`).
2. **Beitreten:** B öffnet den Link. Sind beide da, setzt der Server Startzeit und Deadline der ersten Frage (Serverzeit) und sendet die **öffentliche** Frage per Realtime an beide.
3. **Antworten:** Antworten gehen an einen Route Handler. Der Server prüft mit `check`, misst die Zeit mit seiner Uhr (später `now()` in der DB) und vergibt 500 Punkte plus bis zu 500 Zeitbonus.
4. **Schließen:** Eine Frage schließt, wenn beide geantwortet haben oder die Deadline vorbei ist. Weil keine Funktion dauerhaft läuft, prüft der Server das bei jeder Anfrage; der Client fragt nach Ablauf der Deadline selbst nach. Erst dann gehen Lösung und Punkte an beide, danach die nächste Frage.

Der Zustandsautomat dafür ist eine reine Funktion in `src/core/duel/` und wird ohne Server getestet.

## Ports und Adapter

| Port (Interface, `src/core/ports`) | Heute (lokal, ohne Account) | Später (vorläufig) |
|---|---|---|
| `IdentityPort`: Gast oder Konto, Name | Gast-ID im Cookie | Supabase anonyme Auth, später echtes Konto (Fortschritt bleibt) |
| `DuelStore`: Duelle, Fragen, Antworten | In-Memory im Next-Prozess | Supabase Postgres |
| `RealtimePort`: an beide Spieler senden | Server-Sent Events aus einem Route Handler | Supabase Realtime Broadcast |
| `ProgressStore`: Lernstand, Fehler aus Duellen | `localStorage` im Browser | Supabase Postgres |
| `Clock`: aktuelle Zeit | `Date.now()` bzw. Testuhr | `now()` in der Datenbank |

Welcher Adapter benutzt wird, entscheidet genau eine Datei in `src/server/adapters/`. Supabase-Adapter werden nur als Code ohne Keys geschrieben; es werden keine Accounts angelegt. Der In-Memory-Adapter funktioniert nur mit einem Server-Prozess (`next dev`/`next start`), für Vercel braucht es den Supabase-Adapter.

## Sprachen

- Alle Texte der Oberfläche stehen in `messages/de.json` und `messages/en.json`. Ein Test prüft, dass beide dieselben Schlüssel haben.
- Routen: `/de/…` und `/en/…` (`next-intl`, Middleware wählt die Sprache beim ersten Besuch). Der Sprachschalter oben auf der Startseite und in den Einstellungen wechselt die Route.
- Der Linter verbietet Text direkt im JSX, damit nichts unübersetzt bleibt.
- Ländernamen aus `Intl.DisplayNames` (CLDR, in Node und Browser eingebaut). Die Alias-Liste in `src/geo/` ergänzt „USA“, „Holland“, „Tchad“.

## Technik und Versionen

| Teil | Wahl | Begründung |
|---|---|---|
| Framework | Next.js 16 (App Router) | Entscheidung des Nutzers: Server-Logik und einfacher Deploy. |
| Sprache | TypeScript **6.0.x**, `strict` | TypeScript 7 ist erschienen, aber `typescript-eslint` und `eslint-config-next` unterstützen nur `<6.1`. |
| Linter | **ESLint 9** (flat config) + typescript-eslint `strictTypeChecked` + `eslint-config-next` | `linterOptions.noInlineConfig` schaltet `eslint-disable`-Kommentare technisch ab (HANDOVER). ESLint 10 geht noch nicht, weil `eslint-plugin-react` und `jsx-a11y` nur bis 9 freigegeben sind; `--legacy-peer-deps` wäre eine Lockerung. |
| Tests | **Vitest** | Gleiche API wie Jest, ESM und TypeScript ohne Zusatz. Die Lernplattform braucht für Jest `--experimental-vm-modules` und SWC. |
| UI | MUI + `@mui/material-nextjs` (App-Router-Integration) | HANDOVER. Abdeckung von M3 Expressive: `docs/research/m3-expressive-mui.md`. |
| Sprachen | `next-intl` | Routing `/de`, `/en`, Server- und Client-Komponenten. |
| Flaggen | `flag-icons` (MIT) | SVGs aller Länder, offline. |
| Karte | `world-atlas` (Natural Earth) + `d3-geo` | Grenzen ohne Kartendienst und ohne Key. |
| Paketverwaltung | npm | Eine App, keine Workspaces nötig; die Lernplattform nutzt auch npm. |
| Qualität | Prettier, husky + lint-staged, Claude-Code-Hooks | Wie Lernplattform, plus Sperren gegen das Umgehen. |

## Vergleich mit der Lernplattform

| Thema | Lernplattform | QuizzMe | Warum anders |
|---|---|---|---|
| Framework | Vite + React (SPA) | Next.js App Router | Server-Logik fürs Duell, einfacher Deploy, Open-Graph-Vorschau. |
| Feature-Ordner | `src/features/<funktion>/` (Bulletproof React) | gleich | Bewährt, der Nutzer kennt es. |
| Seiten | `src/app/routes/`, eine kurze Datei pro Route | `src/app/[locale]/…/page.tsx`, ebenfalls kurz | Next-Konvention, gleiche Idee. |
| Datenzugriff | Supabase direkt in `<feature>-api.ts` | Ports + Adapter in `src/server/`, heute nur lokal | Supabase ist noch nicht freigegeben; Features bleiben unabhängig. |
| UI-Bibliothek | shadcn/ui + Tailwind + Radix | MUI mit eigenem Theme | Vorgabe M3 Expressive. |
| Eigenbau-Sperre | Radix nur über `components/ui` | MUI nur über `src/ui`, keine Hex-Farben außerhalb des Themes | Gleiches Prinzip: eine freigegebene Schicht. |
| Linter | oxlint (schnell, TS 7) | ESLint 9 + typescript-eslint | `noInlineConfig` ist Pflicht; oxlint kann Inline-Kommentare nicht abschalten (geprüft an oxlint 1.91). |
| Tests | Jest in `tests/<feature>/` | Vitest in `tests/<bereich>/` | Ordner-Konvention übernommen. |
| Texte | Deutsch in `<funktion>-texts.ts` | `messages/de.json` + `en.json` | Zwei Sprachen sind Pflicht. |
| Größenregeln | 250 Zeilen/Datei, 80/Funktion, Komplexität 12 | gleich | Bewährt. |
| Claude-Hooks | Lint der geänderten Datei nach Edit/Write | dazu Typecheck, PreToolUse-Sperren, Tests vor „fertig“ | Arbeitsregeln im HANDOVER. |

## Grenzen, die der Linter prüft

- `src/core`, `src/geo` und `src/quizzes/*/logic` importieren kein React, kein MUI, kein Next und keine Browser-Globals.
- `src/server` beginnt mit `import 'server-only'` und wird nie aus `features/`, `ui/` oder `view/` importiert. Client-Code bekommt nie `Question`, nur `PublicQuestion`.
- `@mui/*` nur in `src/ui/` (und der MUI-Integration im Root-Layout). Features nutzen die Bausteine aus `ui/`.
- Farben nur aus dem Theme: keine Hex-Farben außerhalb von `src/ui/theme/`.
- Features importieren keine anderen Features.
- Kein Text direkt im JSX, Dateinamen in kebab-case (außer Next-Konventionen wie `page.tsx`), Größen- und Komplexitätsgrenzen wie in der Lernplattform.
