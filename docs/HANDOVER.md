# QuizzMe: Übergabe und Entscheidungen

Stand: 2026-12-21. Dieses Dokument ist die Quelle der Wahrheit für jede neue Sitzung.
Zuerst ganz lesen, dann `docs/PROGRESS.md` (sobald vorhanden) für den aktuellen Stand.

## Arbeitsregeln vom 2026-12-22 (verbindlich, gehen allen anderen Regeln vor)

Anlass: unabhängige Prüfung. Der Code ist gut, aber zu viel Aufwand ging in Dinge, die der Nutzer nicht braucht, und es war lange nichts spielbar.

1. **Fokus:** Nur Tickets aus `docs/TICKETS.md`, in deren Reihenfolge. Keine neuen Quizze, Funktionen oder Pakete außerhalb der Tickets. Gute Ideen als Vorschlag unter „Später“ in `docs/TICKETS.md` eintragen und den Nutzer fragen, nicht bauen.
2. **Fertig heißt ausprobierbar:** Am Ende jedes Tickets dem Nutzer auf einfachem Deutsch schreiben: a) was neu ist (3–5 Punkte), b) wie man es ausprobiert (genaue Befehle, URL, was klicken), c) was fehlt oder bekannt kaputt ist. Ohne etwas Sichtbares ist ein Ticket nicht fertig, außer das Ticket sagt es ausdrücklich.
3. **Prüfung auf GitHub:** Ein GitHub-Actions-Workflow prüft jeden Push auf `main` und jeden Pull Request (`npm ci`, `lint`, `typecheck`, `test`, `build`, `format:check`, Node aus `.nvmrc`). GitHub-Einstellungen ändert nur der Nutzer. Die Hook-Skripte in `scripts/hooks` bleiben, wie sie sind: keine neuen Regeln, kein weiteres Härten, außer eine Sperre wurde nachweislich umgangen; dann zuerst dem Nutzer Bescheid sagen.
4. **Nicht auf Vorrat bauen:** Nur was ein Ticket oder HANDOVER verlangt (z. B. ein Duell hat immer 10 Fragen à 15 Sekunden, keine Auswahl).
5. **Doku kurz:** `docs/PROGRESS.md` höchstens etwa eine Bildschirmseite: aktueller Stand, nächster Schritt, offene Fragen. Details gehören in Commits oder ADRs. Neue ADRs nur für echte Entscheidungen mit Alternativen.
6. **Nicht nur sich selbst prüfen:** Tests prüfen die Anforderungen aus HANDOVER und TICKETS, nicht die eigene Umsetzung: erst aufschreiben, was laut Anforderung passieren muss, dann den Test. Nach jedem Ticket prüft ein frischer Subagent (Typ `researcher`, nur lesend) den Diff. Er bekommt nur den Diff und die Anforderung, nicht Plan oder Begründung, und sucht Fehler und unnötigen Code. Seine Punkte abarbeiten oder kurz begründen, warum nicht.
7. **Im Zweifel fragen:** Bei allem außerhalb der Tickets, bei neuen Abhängigkeiten und bei Änderungen an Konfiguration, Hooks oder GitHub erst fragen, dann machen.

## Produkt (vom Nutzer bestätigt)

- **1-gegen-1-Quiz-Duelle**: Flaggen, Karte (Land markiert, Namen eintippen), später viele weitere Quizze. Die Software muss flexibel erweiterbar sein.
- **Schwierigkeit**: Jedes Item ist vorab als leicht, mittel oder schwer eingestuft. Ein Duell hat einen festen, ausgeglichenen Mix, z. B. 40/30/30.
- **Antwortart nach Stufe**: leicht = 4 Antworten zur Auswahl, mittel = 6 Antworten, schwer = selbst tippen mit Autocomplete. Die Anzahl ist konfigurierbar. Die falschen Antworten sind Länder, die man leicht verwechselt (ähnliche Flagge, Nachbarland), siehe ADR-0016.
- **Schwierigkeit beim Duell** (Nutzer am 2026-12-21): Wählbar sind nur **Leicht / Mittel / Schwer** (Englisch Easy / Medium / Hard, nie „knifflig“). Leicht = 4 Antworten, Mittel = 6 Antworten, Schwer = nur selbst tippen. Der Bot wird mit jeder Stufe stärker. Ein Duell wählt nur **Quiz + Schwierigkeit**, fest sind 10 Fragen und 15 Sekunden pro Frage, damit Gegner mit gleichen Einstellungen leicht zusammenfinden. Die Duell-Einrichtung soll wie ein Spiel aussehen, nicht wie ein Formular.
- **Joker** (Nutzer am 2026-12-22): höchstens zweimal pro Duell. Platz und Aussehen nach dem Vorbild anderer Spiele und nach Bedienbarkeit, nicht als Text-Hinweis mit halben Punkten. Er kostet Punkte, und wer keinen nutzt, wird belohnt (Nutzer am 2026-12-22: „Das sollte Punkte kosten … Und es muss belohnt werden, wer keinen Joker nutzt.“). Beides steht am Knopf und in der Punkte-Anzeige. Die Höhe hat der Nutzer der KI überlassen, Werte in ADR-0018.
- **Antworten tippen** (Nutzer am 2026-12-21): Enter schickt den markierten Vorschlag, standardmäßig den ersten, nicht den halb getippten Text.
- **Nach dem Antworten** (Nutzer am 2026-12-21): Gegen den Bot sieht man das eigene Ergebnis sofort. Im Online-Duell sieht man sofort die eigene Wahl, richtig oder falsch erst nach Rundenende. Der „Weiter“-Knopf zeigt als Füllbalken die Zeit bis zur nächsten Frage.
- **Israel nicht im Spiel** (Nutzer am 2026-12-22: „entferne israel aus dem pool“): Israel wird in keinem Quiz gefragt und nie als falsche Antwort angeboten (Flaggen, Karte, Hauptstädte, Duell). Auf Wunsch des Nutzers vom selben Tag auch aus allen Länderdaten gelöscht (Name, Flagge, Hauptstadt, Nachbarn). Nicht wieder aufnehmen.
- **Aufgeben** (Nutzer am 2026-12-22): Während des Spiels gibt es einen Knopf zum Aufgeben, mit kurzer Rückfrage. Aufgeben zählt als verloren.
- **Autocomplete**: ignoriert Akzente und Groß-/Kleinschreibung, toleriert kleine Tippfehler und erkennt Aliase in mehreren Sprachen (Tschad, Chad, Tchad).
- **Duell-Wertung**: Beide bekommen dieselbe Frage gleichzeitig. Richtig gibt 500 Punkte plus bis zu 500 Zeitbonus. Die Zeit misst der Server. „Wer zuerst richtig antwortet, gewinnt“ kommt später als eigener Blitz-Modus.
- **Lernmodus**: Training allein pro Kategorie mit verteilter Wiederholung. Fehler aus Duellen fließen ein. Nutzer am 2026-12-22: Die App erkennt, wo der Spieler immer wieder Fehler macht, und er übt genau diese Sachen in einem eigenen Bereich. Wie das genau geht, darf von anderen guten Apps abgeschaut werden.
- **Login optional**: Gäste spielen sofort (Name + Einladungslink, Fortschritt lokal). Ein Konto bringt Profil, Fortschritt auf allen Geräten und gewertete Spiele mit Rangliste. Die Rangliste gibt es nur mit Konto. Ein Gast kann ein Konto erstellen und behält dabei seinen Fortschritt.
- **Sprachen**: Die App ist mindestens auf **Deutsch und Englisch** nutzbar, Pflicht ab Tag 1. Dazu **Arabisch** (Nutzer am 2026-12-22: „also ich will das man die auch auf arabisch spielen kann“), von rechts nach links. Umschaltbar über den Sprach-Button oben auf der Startseite und in den Einstellungen. Alle Texte kommen aus Übersetzungsdateien. Ländernamen gibt es in vielen Sprachen über `Intl.DisplayNames` (CLDR) plus eine Alias-Liste.
- **Plattform**: Web-App für Handys zuerst, als PWA installierbar. Später wird derselbe Code mit Capacitor als iOS- und Android-App verpackt. Kein React Native, kein Kotlin oder Swift.

## Design

- Prototyp (Canvas, klickbar): https://claude.ai/artifact/4wxXnfLMRg3pPkUezTFD8N. Der Quellcode der Screens liegt in `docs/prototype/`.
- Stil: **Material 3 Expressive**. Kein Standard-Blau-auf-Weiß, kein Look, der nach generischer KI aussieht.
  - Farben: Petrol `#0E3B43` (Hero, primäre Aktionen), Limette `#D8F25A` (Akzent, Text auf Petrol), Teal `#00696B` / `#9FE3DC` (Spieler „Du“), Koralle `#C2410C` / `#FFB59F` (Gegner), Amber `#FFC94D`, Sand `#F4F1E8` (Hintergrund), Karte `#FBF8F1`, Text `#1C1B17` / `#4A4739`.
  - Schwierigkeit: leicht `#7A9A00`, mittel `#E39B00`, schwer `#0E3B43`.
  - Formen: Expressive-Formen (cookie, clover, sunny) als `clip-path`, asymmetrische Ecken, Buttons in Pillenform.
  - Schrift: Roboto Flex, Überschriften schwer (800–900) und breit (`font-stretch` 115–125 %).
  - Bewegung: federnd (`cubic-bezier(.34,1.56,.64,1)`). `prefers-reduced-motion` wird immer respektiert.
- **UI-Regel**: Fertige Komponenten aus Bibliotheken nutzen (MUI = Material UI von Google), nichts nachbauen, was es schon gibt. Expressive-Formen kommen über **eine** freigegebene Wrapper-Schicht über MUI-Primitives. Farben kommen nur aus dem Theme.
- Vor dem Festschreiben des Themes die Seiten zu M3 Expressive auf m3.material.io lesen. Die erste Recherche fand nur Seiten zu Wear OS. Außerdem prüfen, wie weit MUI M3 und Expressive tatsächlich abdeckt.

## Technik (Next.js am 2026-12-21 vom Nutzer gewählt, Backend Convex am 2026-12-21 vom Nutzer gewählt; Details in `docs/ARCHITECTURE.md`)

Nutzer wörtlich: „warum vite und nicht next? ich glaube next wäre hier sehr sinnvoll. und passauf das es easy deployable ist“

- **App:** Next.js (App Router) + TypeScript strict + MUI mit eigenem M3-Expressive-Theme in `apps/web`. Deutsch und Englisch über `next-intl` mit Sprach-Routing (`/de`, `/en`) und Sprachschalter.
- **Backend: Convex** in `packages/backend` (Datenbank, Server-Funktionen, Live-Abfragen, Scheduler, Convex Auth). **Kein eigener dauerhaft laufender Spielserver.**
- **Deploy-Ziel (später, nicht ohne den Nutzer):** Vercel (Root Directory `apps/web`) per git push, im Build `npx convex deploy`.
- **Duell:** Convex-Mutations sind maßgeblich. Sie bauen die Fragen des Duells, setzen Start und Deadline jeder Runde mit der Serverzeit und werten Antworten. Der Scheduler schließt jede Runde zur Deadline. Beide Clients sehen das Duell über eine Live-Query, die nur die öffentliche Frage enthält. Die Lösung verlässt den Server erst nach dem Ende der Runde.
- **Lokal ohne Account:** Tests mit Vitest und `convex-test` ohne Backend. Für echtes Spielen startet `npm run backend:dev` ein lokales Convex-Backend ohne Account (Daten im Projekt unter `.local/`).
- **Capacitor später:** lädt die deployte Seite bzw. einen statischen Export des Client-Teils. Risiko: Apple lehnt reine Web-Hüllen manchmal ab (Richtlinie 4.2); Abhilfe sind native Extras wie Push und Haptik.
- **Einladungslinks** wie `/d/K7P2` bekommen serverseitig Vorschaukarten (Open Graph) für WhatsApp und Co.
- Quiz-Schnittstelle: Logik (`QuizDefinition`: items, buildQuestions, answerMode, check) getrennt von der Ansicht (`QuizView`), siehe `docs/ARCHITECTURE.md`. Quiz (Inhalt) und Modus (Duell, Lernen, später Blitz und Tagesquiz) sind getrennt.
- Daten: Flaggen-SVGs aus einer freien Bibliothek (z. B. flag-icons), Ländergrenzen aus Natural Earth, eigene Liste mit Schwierigkeiten.

## Entscheidungen des Nutzers vom 2026-12-21 (verbindlich, gehen vor ältere Aussagen)

Nutzer wörtlich: „monorepo immer du musst sicherstellen das es sauber und übersichtlich bleibt npm nutzen ich nutze kein pnpm vitest sind viel besser und das neuste Typscript da es mit go geschrieben wurde und ich weißt nich ob eslint 9 besser ist als oxlint und bitte nicht vergessen ein git repo zu erstellen und es in gitlab (github) zu veröffentlichen.“

- **Monorepo, immer.** npm workspaces: `apps/web` (Next.js), `packages/*` (z. B. `quiz-core`, `quizzes/flags`, `quizzes/map`, `geo-data`, `ui` für Theme und Expressive-Wrapper, `config` für geteilte ESLint- und TS-Konfiguration). Es muss sauber und übersichtlich bleiben: klare Paketgrenzen, die der Linter prüft, keine Zirkelbezüge, jedes Paket mit eigener README in einem Satz. Vercel bekommt als Root Directory `apps/web`. `docs/ARCHITECTURE.md` ist seit 2026-12-21 auf das Monorepo umgeschrieben.
- **npm**, kein pnpm.
- **Vitest** statt Jest.
- **Neuestes TypeScript (7.x, der Go-Compiler)** für Typecheck und Build (`tsc` aus `typescript@7`). Weil typescript-eslint und eslint-config-next nur `typescript <6.1` unterstützen, läuft TS 6.0 zusätzlich **nur als Bibliothek für das Linting** mit, z. B. über einen npm-Alias. Sobald typescript-eslint TS 7 unterstützt, fällt TS 6 weg. Das so in `docs/ARCHITECTURE.md` begründen.
- **Linter:** ESLint 9 (Flat Config) ist der Schiedsrichter: `noInlineConfig`, typbewusste Regeln, Paketgrenzen, Next-Regeln. **oxlint** kommt zusätzlich als schneller Vorab-Check in den Hook nach jeder Änderung (mit `eslint-plugin-oxlint`, damit Regeln nicht doppelt laufen). Ein eigener Check sperrt jede Disable-Kommentarform (`eslint-disable`, `oxlint-disable`, `@ts-ignore`, `@ts-nocheck`, `@ts-expect-error` ohne Begründung). Der Nutzer war unsicher. Wenn sich die Kombination als zu kompliziert erweist, bleibt nur ESLint 9: begründen und in PROGRESS festhalten.
- **GitHub:** Das Repo ist **privat** auf GitHub veröffentlicht, Remote `origin`. Pushen auf `main` ist erlaubt, wenn Lint, Typecheck und Tests grün sind. Kein Force-Push.
- **Backend: Convex** (entschieden vom Nutzer am 2026-12-21, wörtlich: „ok du kansnt gerne convex nutzen“). Es gibt keinen Spike mehr und kein Supabase. Convex übernimmt Datenbank, Server-Funktionen, Live-Abfragen, Scheduler für Rundenende und Auth (Convex Auth mit anonymem Gast, später Konto). Autorisierung prüft jede Funktion selbst, bei Bedarf mit `convex-helpers`. Deploy: Vercel (`apps/web`) plus `npx convex deploy`. Lokal arbeiten nach Möglichkeit ohne Account, z. B. mit einer lokalen Convex-Deployment-Option, falls verfügbar, sonst mit lokalen Adaptern hinter den Ports. Braucht es einen Account oder Keys, legt die der Nutzer selbst an: in PROGRESS unter „Offene Fragen“ vermerken. Alle Supabase-Stellen in `docs/ARCHITECTURE.md`, `docs/TICKETS.md` und diesem Dokument sind am 2026-12-21 auf Convex umgestellt.
- **Der Nutzer programmiert nicht selbst.** Die KI schreibt den gesamten Code und trifft technische Entscheidungen selbst. Dem Nutzer erklärt sie Ergebnisse und Entscheidungen in einfachem Deutsch, ohne Fachjargon.
- **Weiterarbeit ab jetzt in VS Code** (Claude-Code-Erweiterung) in diesem Ordner.
- **T2 bis T8 selbstständig** (Nutzer am 2026-12-21: „mach bis T8 alles selbstädnig durch“). Die drei offenen Fragen in PROGRESS laufen bis zur Antwort mit der aktuellen Lösung. Helfer-Agents: `sonnet` für einfachere Tickets, `opus` für T7 (Duell), um das Nutzungslimit zu schonen.
- **Umfang kürzen erlaubt** (Nutzer am 2026-12-21: „kürze in paar unwichtige sachen selber“). Die KI darf Unwichtiges weglassen oder auf „Später“ schieben, um T2–T8 zu schaffen. Jede Kürzung steht in PROGRESS unter „Gekürzt“. Nicht kürzen: Sperren und Tests (T3/T4), Sicherheit im Duell (Lösung erst nach Rundenende), Deutsch und Englisch.
- **Keine manuelle neue Sitzung** (Nutzer am 2026-12-21: „kannst du es nicht automatisch … weiter machen ohne das ich extra ein neue session machen muss“). Die Sitzung läuft weiter, Claude Code fasst den Verlauf automatisch zusammen, wenn er voll wird. Deshalb nach jedem Ticket `docs/PROGRESS.md` aktualisieren, committen und pushen, damit nach einer Zusammenfassung nichts verloren geht. Das ersetzt die Regel „vor etwa 200k Tokens neue Sitzung“ unten. **Grenze: Zusammenfassung bei etwa 200k Tokens** (Nutzer am 2026-12-21: „bei 200k die grenze“). Umsetzung laut Doku (code.claude.com/docs/en/model-config): Einstellung `autoCompactWindow` in Tokens. Claude fasst etwa 33k vor dieser Grenze zusammen, deshalb 233000. Der Nutzer stellt es für die laufende Sitzung selbst mit `/autocompact 233k` ein. In T3 kommt `"autoCompactWindow": 233000` zusätzlich in die Projekt-`.claude/settings.json` (vom Nutzer gewünscht, ist keine Erlaubnis-Regel).

## Reihenfolge

1. Prototyp ✅
2. Architektur und Ordnerstruktur ✅ (`docs/ARCHITECTURE.md`)
3. Repo-Gerüst
4. Linting und Regeln
5. KI-Setup und Hooks
6. Quiz-Kern und Daten
7. Flaggen-Quiz
8. Echtzeit-Duell (Convex: Mutations, Scheduler, Live-Queries; kein eigener Server)
9. Karten-Quiz
10. Lernmodus, Konten, weitere Quizze

## Arbeitsregeln des Nutzers (verbindlich)

- **Linting nie überspringen**, technisch erzwungen: `linterOptions.noInlineConfig` bzw. keine `eslint-disable`-Kommentare, kein `@ts-ignore`/`@ts-nocheck`, kein `--no-verify` oder `-n` bei Commits, kein `HUSKY=0`, keine Lockerung der Lint- oder TS-Konfiguration. Das wird per PreToolUse-Hook blockiert. **Jede Sperre wird vor dem ersten Feature-Ticket mit einem absichtlichen Verstoß getestet.**
- **Code-Change-Hooks**: Nach jeder Änderung laufen Lint und Typecheck, und Fehler gehen an die KI zurück. Vor „fertig“ laufen alle Tests.
- **KI-Setup** nach den aktuellen Empfehlungen von Anthropic für Claude Code (CLAUDE.md, Hooks, Settings, Subagents, Auto Mode) recherchieren, nicht aus dem Gedächtnis. Das Hook- und Settings-Schema mit dem `claude-code-guide`-Agent bzw. dem `update-config`-Skill prüfen. Das Setup von Andrej Karpathy und Matt Pocock studieren und nur als Ideen nutzen: keine fremden Skripte installieren oder ausführen.
- **Tickets und Subagents**: Arbeit in Tickets aufteilen (`docs/TICKETS.md` oder `docs/tickets/`). Subagents laufen **nie auf Fable**, immer auf `sonnet` oder `opus` mit `effort: medium`. Jeder Subagent liefert zuerst nur einen kurzen Plan. Der Plan wird geprüft (Advisor-Review), erst danach setzt derselbe Agent ihn um (per SendMessage).
- **Modelle umsetzen (beim KI-Setup-Ticket):** Hauptsitzung: Opus 5.5 auf `high`, das wählt der Nutzer in VS Code. Für Subagents feste Rollen in `.claude/agents/*.md` mit `model: sonnet` bzw. `opus` und `effort: medium` in der Frontmatter, z. B. `implementer`, `test-writer`, `researcher`. Dazu in `.claude/settings.json` unter `env` `CLAUDE_CODE_SUBAGENT_MODEL=sonnet` als Standard für Subagents ohne eigenes `model`. **Nie** `fable` und **nie** `CLAUDE_CODE_EFFORT_LEVEL` setzen, weil das alle Effort-Werte überschreibt. Quellen: https://code.claude.com/docs/en/sub-agents, https://code.claude.com/docs/en/model-config
- **Doku-System (Nutzer: „außerdem brauche ich ein docs managment system“):** Die Struktur und die Regeln stehen in `docs/README.md`. Kurz: ADRs in `docs/adr/`, Begriffe in `docs/GLOSSARY.md`, eine README pro Paket, und Doku gehört zur Definition of Done jedes Tickets. Beim KI-Setup-Ticket Markdown-Lint und Linkcheck in `npm run lint` einbauen, dazu einen Hook, der vor „fertig“ an `PROGRESS.md` erinnert. Der Skill `domain-modeling` hält GLOSSARY und ADRs aktuell.
- **Kontext** (geändert am 2026-12-21, siehe „Keine manuelle neue Sitzung“ oben): Die Sitzung läuft durch, Claude Code fasst automatisch zusammen. `docs/PROGRESS.md` nach jedem Ticket aktuell halten, damit nach einer Zusammenfassung nahtlos weitergearbeitet wird. Fachtickets an Helfer-Agents geben, damit die Hauptsitzung schlank bleibt.

## Nicht ohne den Nutzer (solange er weg ist)

- Keine Accounts oder API-Keys anlegen (Convex, Vercel, Hosting usw.), kein Deploy, kein Force-Push. Ein normaler Push zum eigenen privaten GitHub-Repo ist erlaubt (siehe oben).
- In `.claude/settings.json` keine Erlaubnis-Regeln und keinen Permission-Modus für die KI selbst eintragen. Hooks und **deny**-Regeln sind erlaubt. Eine Allowlist kommt nur als Vorschlag in die Doku.
- Nichts außerhalb von `/Users/abdullah/workspace/repos/QuizzMe` ändern. Lernplattform nur lesen.
