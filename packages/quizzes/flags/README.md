# @quizzme/quiz-flags

Das Flaggen-Quiz: `src/logic` (QuizDefinition, für Server und Browser, Einstieg `@quizzme/quiz-flags`) und `src/view` (React, nur Browser, Einstieg `@quizzme/quiz-flags/view`). Die Ansicht zeigt die Flagge als Bild (`FlagPrompt`, `flagsView`).

- **Exportiert:** `.` → `src/logic/index.ts`, `./view` → `src/view/index.ts`
- **Hängt ab von:** `@quizzme/config`, `@quizzme/quiz-core`, `@quizzme/geo-data`; `@quizzme/ui` (nur die Ansicht), `flag-icons` (Flaggen-SVGs)
- **Tests:** `tests/country-names.test.ts` prüft seit T5 die Antwortprüfung mit den echten Länderdaten (Iran/Irak, Niger/Nigeria, Austria/Australia, Aliase, keine doppelten Namen).
- **Ablenker:** `src/data/similar-flags.json` (erzeugt von `node scripts/flag-similarity.mjs` aus den handgepflegten Gruppen in `src/data/flag-lookalike-groups.json` plus Farbtest der `flag-icons`-SVGs) liefert pro Land die ähnlichsten Flaggen, beste zuerst; `similarFlags(id)` ist exportiert. Danach füllt derselbe Kontinent auf (ADR-0016). Test: `tests/similar-flags.test.ts`.
- **Flaggen-Bilder:** Die Web-App kopiert die SVGs aus `flag-icons` vor `dev` und `build` nach `apps/web/public/flags` (`scripts/copy-flags.mjs`, nicht im Git). `FlagPrompt` zeigt `/flags/<code>.svg`. Für Online-Duelle (T7) gibt es den Prompt `flag-asset` mit undurchsichtiger ID unter `/fa/<id>.svg`, damit der Dateiname das Land nicht verrät.
