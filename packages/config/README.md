# @quizzme/config

Geteilte Einstellungen für alle Pakete: die TypeScript-Basis (`tsconfig.base.json`), die Variante für Next.js (`tsconfig.next.json`) und die ESLint-Konfiguration des ganzen Monorepos (`eslint/`); die Tests in `tests/` prüfen, dass die Lint-Regeln nicht gelockert werden.

- **Exportiert:** `tsconfig.base.json`, `tsconfig.next.json`, `@quizzme/config/eslint` (`createEslintConfig({ rootDir })`, genutzt von `eslint.config.mjs` im Root)
- **Hängt ab von:** nichts aus dem Projekt (nur ESLint-Plugins)
- **Aufbau von `eslint/`:** `base.mjs` (TypeScript streng, keine Inline-Abschaltung, Größen, Dateinamen, Hex-Farben), `react.mjs` (Next, React-Hooks, Barrierefreiheit, kein Text im JSX), `boundaries.mjs` (Paketgrenzen, eine Import-Sperre pro Bereich, siehe ADR-0009), `oxlint.mjs` (oxlint-Abgleich und gemeinsame Ignore-Liste, siehe ADR-0010)
- **Fixtures:** `tests/fixtures/` enthält absichtliche Verstöße (Zirkelbezug, falscher Dateiname). Der Ordner ist vom normalen Lint ausgenommen, die Tests prüfen ihn ausdrücklich.
