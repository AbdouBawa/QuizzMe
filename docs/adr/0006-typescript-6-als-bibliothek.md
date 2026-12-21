# ADR-0006: TypeScript 6 als Bibliothek neben TypeScript 7

- **Status:** angenommen (präzisiert ADR-0004)
- **Datum:** 2026-12-21
- **Entschieden von:** KI (in T1 geprüft)

## Kontext
ADR-0004 sagt „TypeScript 7 für Typecheck und Build“. Das Paket `typescript@7` bietet aber die alte Programmier-Schnittstelle nicht mehr an. Werkzeuge, die TypeScript als Bibliothek laden, brauchen sie: typescript-eslint und eslint-config-next (beide verlangen `typescript <6.1`), die Typprüfung in `next build` und `convex codegen`.

## Entscheidung
TS 6.0.3 ist unter dem Namen `typescript` installiert, TS 7.1.2 als npm-Alias `typescript-7`. `npm run typecheck` (`scripts/typecheck.mjs`) prüft alle Pakete mit TS 7. Alle anderen Werkzeuge bekommen TS 6.

## Alternativen
TS 7 unter dem Namen `typescript`: ESLint und `next build` funktionieren dann nicht, und `npm install` bräuchte `--legacy-peer-deps` (verboten). Nur TS 6: widerspricht dem Wunsch des Nutzers.

## Folgen
`next build` prüft zusätzlich mit TS 6. Die `tsconfig`-Optionen müssen in beiden Versionen gültig sein. Sobald typescript-eslint, Next und Convex TS 7 unterstützen, fällt TS 6 weg.
