# ADR-0004: TypeScript 7, ESLint 9 als Schiedsrichter, oxlint als schneller Vorab-Check, Vitest

- **Status:** angenommen
- **Datum:** 2026-12-21
- **Entschieden von:** Nutzer + KI

## Kontext
Der Nutzer will das neueste TypeScript, und Linting darf nie übersprungen werden können.

## Entscheidung
TypeScript 7 (Go-Compiler) für `npm run typecheck`. TS 6.0.3 ist unter dem Namen `typescript` installiert und dient nur Werkzeugen, die TypeScript als Bibliothek laden (typescript-eslint, die Typprüfung in `next build`, `convex codegen`), bis diese TS 7 unterstützen. (Präzisiert am 2026-12-21 in T1: `typescript@7` bietet die alte Bibliotheks-Schnittstelle nicht mehr an.) ESLint 9 mit `noInlineConfig`. oxlint als schneller Check im Hook nach jeder Änderung. Vitest für Tests.

## Alternativen
Nur oxlint: Es kann Inline-Kommentare nicht abschalten und hat weniger Regeln. ESLint 10: Die React-Plugins unterstützen es noch nicht.

## Folgen
Zwei TS-Versionen, bis typescript-eslint nachzieht. Danach fällt TS 6 weg (neues ADR).
