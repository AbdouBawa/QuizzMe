# @quizzme/quiz-core

Reine Spiellogik ohne React, ohne Browser-APIs und ohne Convex: Modell, Fragen bauen, Antwortprüfung samt Autocomplete, Punkte und Ports (der Duell-Zustandsautomat kommt mit T7).

- **Exportiert:** `.` → `src/index.ts`
- **Hängt ab von:** nur `@quizzme/config` (keine Projektpakete)
- **Inhalt:**
  - `src/model`: `Level`, `Mix`, `AnswerMode`, `Answer`, `Question`, `PublicQuestion` mit `toPublicQuestion` (einziger Weg zur öffentlichen Frage) und `QuizDefinition`.
  - `src/questions`: `buildQuestions`. Fester Mix nach größtem Rest; fehlt einer Stufe ein Item, springt die nächste Stufe ein (leicht ↔ mittel ↔ schwer). Kein Item doppelt, Optionen sind Item-IDs in zufälliger Reihenfolge. `buildQuestion` baut eine einzelne Frage zu einem festen Item (Lernmodus). Falsche Optionen (Ablenker, `pickDistractors`) kommen zuerst aus `similar`, dann aus derselben `group`, sonst zufällig (ADR-0016). Standard: leicht 4, mittel 6 Antworten, schwer Tippen.
  - `src/answer`: `normalize`, `damerauLevenshtein`, `createNameIndex` (`match`, `search`) und `checkAnswer`. Toleranz nach Länge des Kandidaten: bis 4 Zeichen 0, bis 8 Zeichen 1, sonst 2 Tippfehler. Ein exakter Treffer gewinnt, ein Gleichstand zwischen zwei Items wird abgelehnt (Niger/Nigeria).
  - `src/scoring`: `scoreAnswer`, 500 Punkte plus bis zu 500 Zeitbonus (linear), falsch oder zu spät 0, mit Joker 200 weniger (`HINT_COST`).
  - `src/hint`: der Joker. `createHint` (aus Seed und Frage-Index, deshalb in Browser und Server gleich), `evaluateHintRequest` (nur in der offenen Runde, vor der eigenen Antwort), `HINTS_PER_DUEL` und `hintsLeft` (zwei pro Duell), `hintBonus` (100 Punkte am Ende für jeden gesparten).
  - `src/party`: Regeln der Lobby (ADR-0023). `MIN_PARTY_PLAYERS`, `MAX_PARTY_PLAYERS`, `isAway`, `takesPart`, `expectedPlayers` (auf wen die Runde wartet) und `placements` (gleiche Punkte, gleicher Platz).
  - `src/learn`: der Lernmodus (ADR-0017). `review` (Leitner-Boxen), `pickMistakes` und `pickNewItems` (welche Items drankommen), `confusions` und `weakestGroup` (Muster in den Fehlern), `startPractice` und `answerPractice` (Ablauf einer Übungsrunde).
  - `src/ports`: `Rng` mit `createSeededRng` (mulberry32, gleicher Seed → gleiche Fragen) und `Clock`.
