# Bauplan für die Lobby mit mehreren Spielern (T12)

Stand: 2026-12-22. Umgesetzt in T12, was gilt, steht in [ADR-0023](../adr/0023-lobby-fuer-mehrere-spieler.md).

## Wunsch des Nutzers

Eine Person erstellt eine Lobby, andere treten bei, der Host startet, wann er will. Mindestens eine Person muss drin sein. Am Ende ein Ranking mit den Punkten aller Spieler.

Annahme: „mindestens eine Person“ heißt Host plus eine weitere.

## Datenmodell: eigene Tabellen

Der Duell-Code geht überall von genau zwei Spielern aus (zum Beispiel `hostId` und `guestId` in `schema.ts`, `PLAYERS_PER_DUEL` in `play.ts`, `online.ts` und `view.ts`, Aufgeben beendet das Spiel für alle in `forfeit.ts`). Darum neue Tabellen statt Umbau: `parties`, `partyMembers`, `partyRounds`, `partyAnswers`, `partyHints`. Laufende Duelle und Daten in Produktion bleiben unberührt. Fragen bauen, Antworten prüfen, Punkte und Zeitplan werden wiederverwendet.

## Höchstens 8 Spieler

Convex Free hat 1 Mio. Aufrufe und 1 GB Datenbank-Verkehr im Monat, Live-Updates zählen mit. Aufrufe pro Frage höchstens etwa N² + 6N + 2 (aus dem Code gerechnet, nicht gemessen):

| Spieler | Aufrufe pro Spiel | Spiele pro Monat |
|---|---|---|
| 8 | ca. 1.150 | ca. 850 |
| 12 | ca. 2.200 | ca. 450 |
| 20 | ca. 5.200 | ca. 190 |

Dafür nötig: eine gemeinsame Live-Abfrage für alle (wird zwischengespeichert) und eine kleine persönliche. Nach T12a im Convex-Dashboard nachmessen.

## Ablauf und Regeln

- Beitreten über Link `/p/CODE` oder Code. Start nur durch den Host.
- Wer nach dem Start kommt, spielt ab der nächsten Frage mit 0 Punkten mit.
- Wer 2 Fragen in Folge verpasst, gilt als abwesend, niemand wartet mehr auf ihn. Eine Antwort macht ihn wieder aktiv.
- Die Runde endet, sobald alle Aktiven geantwortet haben, sonst nach 15 Sekunden.
- Verlässt der Host die Lobby, wird der Nächste Host. Im Spiel steuert der Server weiter.
- Der Host kann Spieler in der Lobby entfernen.
- Punkte und Joker wie im Duell. Den Bonus für gesparte Joker bekommt nur, wer ab Frage 1 dabei war.
- Gleichstand: gleicher Platz (1, 1, 3).
- Ranking nach jeder Frage kurz (Top 3 und eigener Platz), am Ende alle mit Podest.
- „Nochmal“: gleiche Lobby, gleicher Code, der Host darf Quiz und Stufe wechseln.

## Sicherheit

- Punkte erst beim Rundenende speichern, sonst verrät der Punktestand die Lösung.
- Die gemeinsame Abfrage braucht einen geheimen Schlüssel, den nur Mitglieder bekommen. Beim Entfernen wird er neu erzeugt.
- Spieler heißen nach außen Platznummer, nie Datenbank-ID. Der Server prüft die Host-Rechte.

## Namen

`lobby` ist im Code schon eine Duell-Phase, `group` ein Kontinent. In der App heißt es „Lobby“, im Code `Party`, `PartyMember`, `host` und `standings`.

## Tickets

Jeder Push auf `main` geht live, darum ist jeder Teil allein spielbar.

1. **T12a Lobby spielen:** erstellen, per Link beitreten, starten, 10 Fragen, Ranking am Ende, Regel für Abwesende.
2. **T12b Lobby verwalten:** Code eintippen, verlassen, entfernen, Host-Wechsel, später dazukommen.
3. **T12c Weiterspielen:** Nochmal mit anderem Quiz, Ranking zwischen den Fragen.

## Offen für den Nutzer

1. Wie viele Spieler höchstens? Empfehlung: 8.
2. Ranking nach jeder Frage oder nur am Ende? Empfehlung: nach jeder Frage kurz.
3. Nach dem Start noch dazukommen? Empfehlung: ja, mit 0 Punkten.
