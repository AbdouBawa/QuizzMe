# @quizzme/backend

Das Convex-Backend: Schema, Queries, Mutations und Scheduler in `convex/`, Tests mit `convex-test` in `tests/`; `convex/_generated` wird committet.

- **Exportiert:** die erzeugte Convex-`api` aus `convex/_generated` (nur für `apps/web/src/convex`)
- **Hängt ab von:** `@quizzme/quiz-core`, `@quizzme/quiz-flags`, `@quizzme/quiz-map`, `@quizzme/quiz-capitals` (Logik-Einstiege), `@quizzme/config`; in Tests `@quizzme/geo-data`

## Öffentliche Funktionen

Jede Funktion bekommt den Gast-Token (`token`, ADR-0014) und prüft zuerst mit `requirePlayer`, wer aufruft. Ausnahme: `online.state` zeigt die Einladungs-Vorschau auch Gästen, die noch keinen Namen haben (ADR-0019).

| Funktion             | Argumente                                                                                      | Ergebnis                                                                                                                                                                                                      |
| -------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `players.ensure`     | `token`, `name`                                                                                | `{ name }`; legt den Gast an oder benennt ihn um                                                                                                                                                              |
| `duels.create`       | `token`, `quizId: "flags" \| "map" \| "capitals"`, `difficulty?: "easy" \| "medium" \| "hard"` | `{ inviteCode }` (6 Zeichen)                                                                                                                                                                                  |
| `duels.join`         | `token`, `inviteCode`                                                                          | `null`; erneutes Beitreten ändert nichts, ein Dritter bekommt `duel-full`                                                                                                                                     |
| `duels.start`        | `token`, `inviteCode`                                                                          | `null`; nur der Gastgeber, nur mit Gegner                                                                                                                                                                     |
| `duels.submitAnswer` | `token`, `inviteCode`, `roundIndex`, `answer`                                                  | `{ accepted: true }`; sonst Fehler `not-open`, `late`, `duplicate`, `invalid-answer`, `not-a-member`                                                                                                          |
| `duels.requestHint`  | `token`, `inviteCode`, `roundIndex`, `locale`                                                  | `Hint`; ein zweiter Aufruf in derselben Runde liefert denselben Joker, sonst Fehler `not-open`, `late`, `answered`, `no-hints-left` (zwei pro Duell), `not-a-member`                                          |
| `duels.view`         | `token`, `inviteCode`                                                                          | Live-Ansicht (`role: "member"`) oder Vorschau (`role: "visitor"`, mit Quiz und Schwierigkeit), `null` ohne Duell; mit `myHint`, `myHintsLeft`, `opponentHintUsed`; `hintBonus` pro Spieler ist bis zum Ende 0 |

Für die Web-App (T7):

| Funktion         | Argumente                                                                     | Ergebnis                                                                                                                                                                                                                                                                                                       |
| ---------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `online.state`   | `token`, `inviteCode`                                                         | wie `duels.view`, dazu `myAnswer` (eigene Antwort), `nextStartsAt`, `results` (erst am Ende, mit Lösungen; `cutOff`: Runde war beim Aufgeben noch offen), `forfeited` (`"me"`, `"opponent"` oder `null`), `isRematch`, `rematch` (wer gefragt hat, `settings` des Vorschlags, Code und Phase des neuen Duells) |
| `forfeit.giveUp` | `token`, `inviteCode`                                                         | `null`; beendet das Duell sofort, wer aufgibt, verliert auch mit mehr Punkten; sonst Fehler `not-started`, `not-a-member`. Ein zweiter Aufruf ändert nichts                                                                                                                                                    |
| `rematch.ask`    | `token`, `inviteCode`, `settings?` (Quiz und Stufe, sonst wie das alte Duell) | `{ inviteCode }` des neuen Duells oder `null`, solange der andere nicht dasselbe will (ADR-0020, ADR-0021); sonst Fehler `not-finished`, `not-a-member`                                                                                                                                                        |
| `rematch.begin`  | `token`, `inviteCode`                                                         | `null`; startet das neue Duell nur in der ersten Minute nach der Zusage, danach bleibt es in der Lobby; Fehler wie `duels.start`                                                                                                                                                                               |
| `clock.now`      | `token`                                                                       | Serverzeit in ms, nur für die Anzeige der Restzeit. Eine Mutation, weil Queries gespeicherte Ergebnisse liefern dürfen                                                                                                                                                                                         |

Für die Lobby (T12, ADR-0023), in `convex/party/`:

| Funktion                                     | Argumente                                                                | Ergebnis                                                                                                             |
| -------------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `party.lobby.create`                         | `token`, `quizId`, `difficulty`                                          | `{ inviteCode }`; wer erstellt, ist Host                                                                             |
| `party.lobby.join`                           | `token`, `inviteCode`                                                    | `null`; auch im laufenden Spiel, dann ab der nächsten Frage; sonst Fehler `party-full`, `removed`, `party-not-found` |
| `party.lobby.leave`                          | `token`, `inviteCode`                                                    | `null`; geht der Host, wird der Nächste Host                                                                         |
| `party.lobby.remove`, `.configure`, `.start` | dazu `seat` oder `quizId`, `difficulty`                                  | `null`; nur der Host und nur im Warteraum; sonst Fehler `not-host`, `already-started`, `not-enough-players`          |
| `party.lobby.again`                          | `token`, `inviteCode`                                                    | `null`; zurück in den Warteraum, 30 Sekunden nach dem Spiel darf das jeder                                           |
| `party.play.submitAnswer`, `.requestHint`    | `token`, `inviteCode`, `game`, `roundIndex`, dazu `answer` oder `locale` | wie im Duell; `game` zählt die Spiele einer Lobby                                                                    |
| `party.play.wake`                            | `token`, `inviteCode`                                                    | `null`; ein abwesender Spieler ist wieder da                                                                         |
| `party.view.me`                              | `token`, `inviteCode`                                                    | eigene Ansicht mit dem Schlüssel für `board`, oder Vorschau für Besucher                                             |
| `party.view.board`                           | `inviteCode`, `key`                                                      | was alle sehen, ohne Lösung und Punkte der offenen Runde; `null` mit falschem Schlüssel                              |

## Aufbau

- `duels.ts`: die öffentlichen Duell-Funktionen, dünn. Logik in `lobby.ts`, `play.ts`, `view.ts`.
- `rounds.ts`: interne Funktionen `open` und `close` für den Scheduler. Beide tun nichts, wenn die Runde schon weiter ist.
- `registry.ts`: baut die Fragen eines Duells aus dem Seed neu und macht aus dem Prompt des Quiz den `WirePrompt` für den Client (ADR-0015, ADR-0019).
- `party/`: die Lobby. `data.ts` (lesen und Rechte prüfen), `lobby.ts` (Warteraum), `play.ts` (Antworten, Joker), `rounds.ts` (Scheduler), `view.ts` mit `shapes.ts` (was der Client sieht).
- `assets.ts`: erzeugt von `scripts/flag-assets.mjs`, nicht von Hand ändern.
- `guest.ts`, `players.ts`, `validators.ts`: Gast-Token, Spieler, Eingabeprüfung.

Fehler kommen als `ConvexError` mit einem kurzen Code (z. B. `"late"`); die Web-App übersetzt sie.

## Lokal

`npm run backend:dev` startet ein lokales Convex ohne Account (ADR-0008). `node scripts/convex-local.mjs dev --once` erzeugt `convex/_generated` neu.
