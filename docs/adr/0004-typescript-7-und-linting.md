# ADR-0004: TypeScript 7, ESLint 9 als Schiedsrichter, oxlint als schneller Vorab-Check, Vitest

- **Status:** angenommen
- **Datum:** 2026-12-21
- **Entschieden von:** Nutzer + KI

## Kontext
Der Nutzer will das neueste TypeScript, und Linting darf nie übersprungen werden können.

## Entscheidung
TypeScript 7 (Go-Compiler) für Typecheck und Build. TS 6.0 läuft nur als Bibliothek für typescript-eslint mit, bis dieses TS 7 unterstützt. ESLint 9 mit `noInlineConfig`. oxlint als schneller Check im Hook nach jeder Änderung. Vitest für Tests.

## Alternativen
Nur oxlint: Es kann Inline-Kommentare nicht abschalten und hat weniger Regeln. ESLint 10: Die React-Plugins unterstützen es noch nicht.

## Folgen
Zwei TS-Versionen, bis typescript-eslint nachzieht. Danach fällt TS 6 weg (neues ADR).
