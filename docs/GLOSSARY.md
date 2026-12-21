# Glossar

Feste Begriffe für Doku **und** Code. In Klammern der englische Name im Code.

| Begriff | Code | Bedeutung |
|---|---|---|
| Quiz | `QuizDefinition` | Ein Quiz-Baustein, z. B. Flaggen oder Karte. Liefert Items, baut Runden, prüft Antworten. |
| Modus | `Mode` | Wie gespielt wird: Duell, Lernen, später Blitz und Tagesquiz. Unabhängig vom Quiz. |
| Item | `QuizItem` | Ein abfragbares Ding, z. B. ein Land mit Flagge. Hat eine Schwierigkeit. |
| Schwierigkeit | `Level` | `easy`, `medium` oder `hard`, vorab pro Item festgelegt. |
| Mix | `Mix` | Anteil von leicht, mittel und schwer in einem Duell, z. B. 40/30/30. |
| Antwortart | `AnswerMode` | `choice4` (leicht), `choice3` (mittel), `type` (schwer, Tippen mit Autocomplete). |
| Frage | `Question` | Ein Item in einer Runde, mit Antwortart und ggf. Auswahlmöglichkeiten. |
| Öffentliche Frage | `PublicQuestion` | Was der Client sieht, **ohne** Lösung. |
| Duell | `Duel` | Ein 1-gegen-1-Spiel mit fester Fragenanzahl. |
| Runde | `Round` | Eine Frage im Duell: Start, Deadline, Antworten, Punkte. |
| Punkte | `score` | 500 für richtig plus bis zu 500 Zeitbonus, vom Server berechnet. |
| Einladungscode | `inviteCode` | Kurzer Code im Link, z. B. `K7P2`. |
| Gast | `guest` | Anonymer Account ohne Anmeldung. Kann später Konto werden. |
| Konto | `account` | Angemeldeter Nutzer mit Profil und Rangliste. |
| Lernkarte | `ReviewItem` | Ein Item im Lernmodus mit Wiederholungsplan (verteilte Wiederholung). |
| Alias | `alias` | Andere gültige Schreibweise, z. B. „Chad“ für „Tschad“. |
