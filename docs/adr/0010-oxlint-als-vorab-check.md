# ADR-0010: oxlint bleibt als schneller Vorab-Check, ESLint bleibt Schiedsrichter

- **Status:** angenommen
- **Datum:** 2026-12-21
- **Entschieden von:** KI (Ticket T2, Rahmen aus ADR-0004)

## Kontext
ADR-0004 sieht oxlint als schnellen Vorab-Check neben ESLint vor, mit `eslint-plugin-oxlint`, damit keine Regel doppelt läuft. Falls die Kombination zu kompliziert wird, darf oxlint wegfallen. Zwei Risiken: `eslint-plugin-oxlint` schaltet ESLint-Regeln ab, und oxlint kennt kein `noInlineConfig`, ein `oxlint-disable`-Kommentar würde also wirken.

## Entscheidung
oxlint 1.98 bleibt. Konfiguration in `.oxlintrc.json` (Kategorien `correctness` und `suspicious`, Plugins typescript, react, jsx-a11y, import, unicorn). `eslint-plugin-oxlint` steht als letzter Block in der ESLint-Konfiguration und schaltet nur die Regeln ab, die oxlint selbst prüft.

- `npm run lint:fast` = nur oxlint. `npm run lint` = `next typegen`, dann oxlint, dann ESLint. `lint` bleibt damit vollständig, auch für die an oxlint abgegebenen Regeln.
- ESLint verbietet per `no-warning-comments` alle Kommentare `eslint-disable`, `eslint-enable`, `oxlint-disable`, `oxlint-enable`. So wirkt auch ein `oxlint-disable` nicht unbemerkt.
- Wächter-Regeln (Kommentar-Sperre, `ban-ts-comment`, Import-Sperre, Hex-Farben, Browser-Objekte, `no-cycle`, Größenregeln, i18next) sind in oxlint nicht aktiv und bleiben in ESLint auf „error“. Der Test `packages/config/tests/config-shape.test.ts` prüft das an der fertigen Konfiguration. Er prüft auch, dass jede „error“-Regel aus `strictTypeChecked` entweder in ESLint an ist oder von oxlint geprüft wird.
- Beide Linter nutzen eine Ignore-Liste: ESLint liest `ignorePatterns` aus `.oxlintrc.json`.
- Abgeschaltet in oxlint: `react/react-in-jsx-scope`, weil die App die automatische JSX-Umwandlung (`jsx: react-jsx`) nutzt und die Regel dafür falsch meldet.

## Alternativen
Nur ESLint: einfacher, aber der Hook nach jeder Änderung wäre langsamer. oxlint ohne `eslint-plugin-oxlint`: doppelte Meldungen.

## Folgen
Eine Regel, die oxlint neu bekommt, verschwindet aus ESLint, wird aber von `npm run lint` weiter geprüft. Wer eine Wächter-Regel in `.oxlintrc.json` einschaltet, lässt den Test scheitern; dann die Regel dort wieder abschalten. `oxlint` und `eslint-plugin-oxlint` immer auf dieselbe Version heben (beide fest auf 1.98.0).
