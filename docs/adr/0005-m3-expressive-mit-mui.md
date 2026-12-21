# ADR-0005: Material 3 Expressive mit MUI

- **Status:** angenommen
- **Datum:** 2026-12-21
- **Entschieden von:** Nutzer + KI

## Kontext
Die App soll nach Google Material aussehen, aber ausdrucksstark, nicht wie generische KI-UI. Fertige Komponenten statt Nachbau.

## Entscheidung
MUI mit eigenem Theme aus M3-Tokens (Farben, Roboto Flex, Formen, Federn). Expressive-Formen über **eine** Wrapper-Schicht in `packages/ui`.

## Alternativen
`@material/web`: nur noch in Wartung. Eigene Komponenten: verboten.

## Folgen
MUI unterstützt M3 nicht offiziell, deshalb pflegen wir die Tokens selbst. Siehe `research/m3-expressive-mui.md`.
