# Glossar

Feste Begriffe für Doku **und** Code. In Klammern der englische Name im Code.

| Begriff | Code | Bedeutung |
|---|---|---|
| Quiz | `QuizDefinition` | Ein Quiz-Baustein, z. B. Flaggen oder Karte. Liefert Items, baut Runden, prüft Antworten. |
| Städte-Quiz | `citiesQuiz`, `City` | Eine Stadt ist als Punkt auf der Weltkarte markiert, der Spieler nennt sie. Item-ID wie `newyorkcity`. |
| Modus | `Mode` | Wie gespielt wird: Duell, Lernen, später Blitz und Tagesquiz. Unabhängig vom Quiz. |
| Item | `QuizItem` | Ein abfragbares Ding, z. B. ein Land mit Flagge. Hat eine Schwierigkeit. |
| Schwierigkeit | `Level` | `easy`, `medium` oder `hard`, vorab pro Item festgelegt. |
| Mix | `Mix` | Anteil von leicht, mittel und schwer in einem Duell, z. B. 40/30/30. |
| Antwortart | `AnswerMode` | `{ kind: "choice", optionCount }` (Standard: leicht 4, mittel 6) oder `{ kind: "type" }` (schwer, Tippen mit Autocomplete). Pro Stufe konfigurierbar. |
| Ablenker | `distractor` | Falsche Antwort bei einer Auswahlfrage. Bevorzugt verwechselbare Items (`similar`, z. B. ähnliche Flaggen oder Nachbarländer), dann dieselbe Gruppe (`group`, z. B. Kontinent), sonst zufällig (ADR-0016). |
| Antwort | `Answer` | Was ein Spieler abgibt: `{ kind: "choice", itemId }` oder `{ kind: "text", text }`. |
| Frage | `Question` | Ein Item in einer Runde, mit Antwortart, Prompt und ggf. Auswahlmöglichkeiten (Item-IDs, gemischt). |
| Prompt | `prompt` | Was gezeigt wird (z. B. die Flagge). Vom Quiz festgelegte, undurchsichtige Nutzlast. |
| Öffentliche Frage | `PublicQuestion` | Was der Client sieht, **ohne** Lösung. Entsteht nur über `toPublicQuestion`. |
| Duell | `Duel` | Ein 1-gegen-1-Spiel mit fester Fragenanzahl. |
| Duell-Format | `DUEL_CONFIG` | Fest für alle Duelle: 10 Fragen, 15 Sekunden pro Frage, 3 Sekunden Pause nach jeder Runde. Gleiches Format macht Gegner leichter zu finden. |
| Duell-Schwierigkeit | `DuelDifficulty` (Web: `DifficultyId`) | Die eine Einstellung im Setup: Leicht (4 Antworten), Mittel (6 Antworten), Schwer (nur Tippen). Legt Mix, Antwortart und Stärke des Bots fest (`DUEL_PRESETS`). Nicht verwechseln mit der Schwierigkeit eines Items. |
| Bot | `planBot` | Lokaler Gegner ohne Netz. Wird mit der Duell-Schwierigkeit genauer und schneller. |
| Eigene Antwort | `OwnAnswerState` | Was der Spieler vor Rundenende über seine Antwort sieht: gegen den Bot sofort richtig/falsch (`judged`), online nur die gesperrte Auswahl (`locked`). |
| Joker | `Hint` | Freiwillige Hilfe in einer offenen Frage, höchstens zweimal pro Duell (`HINTS_PER_DUEL`). Eine richtige Antwort bringt damit 200 Punkte weniger (`HINT_COST`), jeder gesparte Joker am Ende 100 (`UNUSED_HINT_BONUS`). Bei Auswahlfragen 50:50 (die Hälfte der Antworten fällt weg), beim Tippen der Anfangsbuchstabe. Im Code heißt er weiter `hint`. |
| Aufgeben | `forfeitedBy` | Ein Spieler beendet das Online-Duell. Er verliert, auch wenn er mehr Punkte hat. |
| Revanche | `rematch` | Neues Online-Duell mit demselben Gegner ohne neuen Link, mit demselben oder einem anderen Spiel. Beide müssen zustimmen (ADR-0020, ADR-0021). |
| Lobby | `Party` | Online-Spiel für 2 bis 8 Spieler mit denselben Fragen und einer Rangliste (ADR-0023). Im Code nie `lobby`, so heißt schon die Duell-Phase vor dem Start. |
| Warteraum | `WaitingRoom` | Die Seite einer Lobby vor dem Spiel (Phase `lobby`): Code, Spieler, Quiz und Stufe. |
| Host | `hostSeat` | Der Spieler, der die Lobby leitet: startet, ändert das Spiel, entfernt Spieler. |
| Platznummer | `seat` | So heißen Spieler einer Lobby nach außen, statt mit ihrer Datenbank-ID. Nicht verwechseln mit dem Platz in der Rangliste (`place`). |
| Rangliste | `standings` | Alle Spieler einer Lobby nach Punkten. Gleiche Punkte, gleicher Platz (`placements`: 1, 1, 3). |
| Abwesend | `isAway` | Hat zwei Fragen in Folge verpasst (`AWAY_AFTER`). Die Runde wartet nicht mehr auf diesen Spieler. |
| Serverzeit | `clock.now` | Die Uhr des Servers. Sie entscheidet online über Fristen und Punkte, der Browser zeigt die Restzeit nur an. |
| Runde | `Round` | Eine Frage im Duell: Start, Deadline, Antworten, Punkte. |
| Punkte | `score` | 500 für richtig plus bis zu 500 Zeitbonus, mit Joker 200 weniger. Am Ende kommt der Bonus für gesparte Joker dazu (`hintBonus`). Online vom Server berechnet. |
| Einladungscode | `inviteCode` | Kurzer Code im Link, z. B. `K7P2`. |
| Gast | `guest` | Spieler ohne Anmeldung, erkannt am Gast-Token. Kann später Konto werden. |
| Gast-Token | `guestToken` | Geheime Zufallszeichenkette im Browser, die einen Gast ausweist. Der Server speichert nur ihren Hash (ADR-0014). |
| Duell-Phase | `DuelPhase` | Stand eines Duells: `lobby`, `countdown`, `round-open`, `round-closed`, `finished`. |
| Draht-Prompt | `WirePrompt` | Der Prompt, wie ihn der Client bekommt, z. B. `{ kind: "flag-asset", asset }` mit undurchsichtiger Asset-ID (ADR-0015); für Karte und Hauptstädte siehe ADR-0019, für Städte `{ kind: "city-point", lon, lat }` (ADR-0022). |
| Konto | `account` | Angemeldeter Nutzer mit Profil und Rangliste. |
| Lernkarte | `ReviewItem` | Lernstand eines Items: Box, nächster Termin, Anzahl Fehler und womit es verwechselt wurde (ADR-0017). |
| Box | `box` | Lernstufe einer Lernkarte, 1 (gerade falsch) bis 5 (gelernt, `LEARNED_BOX`). Falsch → zurück in Box 1. |
| Offener Fehler | `openMistakes` | Lernkarte, die noch nicht gelernt ist. **Fällig** (`dueMistakes`) heißt: Ihr Termin ist erreicht. |
| Verwechslung | `Confusion` | Zwei Items, die der Spieler durcheinanderbringt, z. B. Norwegen und Island. |
| Schwachstelle | `weakestGroup` | Gruppe (Kontinent) mit den meisten offenen Fehlern, erst ab 3. |
| Übungsrunde | `PracticeSession` | Bis zu 10 Fragen im Lernmodus ohne Zeitdruck. Falsches kommt in derselben Übungsrunde noch einmal. |
| Alias | `alias` | Andere gültige Schreibweise, z. B. „Chad“ für „Tschad“. |
| Namensindex | `NameIndex` | Alle gültigen Namen der Items. `match` prüft eine getippte Antwort, `search` liefert Vorschläge fürs Autocomplete. |
| Normalisieren | `normalize` | Text vergleichbar machen: klein, ohne Akzente, ohne Satzzeichen. |
| Zufallsquelle | `Rng` | Hineingegebener Zufall. Gleicher Seed, gleiche Fragen. |
