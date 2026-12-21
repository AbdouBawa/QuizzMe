# @quizzme/quiz-flags

Das Flaggen-Quiz: `src/logic` (QuizDefinition, für Server und Browser, Einstieg `@quizzme/quiz-flags`) und `src/view` (React, nur Browser, Einstieg `@quizzme/quiz-flags/view`); bis T6 nur ein Platzhalter.

- **Exportiert:** `.` → `src/logic/index.ts`, `./view` → `src/view/index.ts`
- **Hängt ab von:** `@quizzme/config`, `@quizzme/quiz-core`, `@quizzme/geo-data`; später `@quizzme/ui` (nur die Ansicht)
- **Tests:** `tests/country-names.test.ts` prüft seit T5 die Antwortprüfung mit den echten Länderdaten (Iran/Irak, Niger/Nigeria, Austria/Australia, Aliase, keine doppelten Namen).
- **Ablenker:** `src/data/similar-flags.json` (erzeugt von `node scripts/flag-similarity.mjs` aus den handgepflegten Gruppen in `src/data/flag-lookalike-groups.json` plus Farbtest der `flag-icons`-SVGs) liefert pro Land die ähnlichsten Flaggen, beste zuerst; `similarFlags(id)` ist exportiert. Danach füllt derselbe Kontinent auf (ADR-0016). Test: `tests/similar-flags.test.ts`.
