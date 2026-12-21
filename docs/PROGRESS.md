# QuizzMe: Fortschritt

Dieses Dokument ist der aktuelle Arbeitsstand. Eine neue Sitzung liest zuerst `docs/HANDOVER.md`, dann diese Datei.

Stand: 2026-12-21

## Erledigt

- Prototyp (vorherige Sitzung), Quellen in `docs/prototype/`.
- `docs/HANDOVER.md` gelesen, Lernplattform (`../uni/lernplattform`) zum Vergleich gelesen.
- Schritt 2: `docs/ARCHITECTURE.md` (Ordnerstruktur, Quiz-Schnittstelle getrennt in Logik/Ansicht, Ports und Adapter, Vergleich zur Lernplattform). Tickets in `docs/TICKETS.md`.

## In Arbeit

- Recherche: Claude-Code-Setup (Anthropic), Ideen von Karpathy und Pocock, M3 Expressive und Abdeckung durch MUI.

## Als Nächstes

Tickets T1–T8 in `docs/TICKETS.md`, der Reihe nach. T5 beginnt erst, wenn T4 (alle Sperren getestet) fertig ist.

## Offene Fragen an den Nutzer

Keine davon blockiert die Arbeit; bis zur Antwort gilt jeweils der erste Vorschlag.

1. **Monorepo** (`apps/` + `packages/`) statt einer einzigen App: freigeben? Grund: Spiellogik muss im Browser und auf dem Duell-Server laufen.
2. **npm workspaces statt pnpm**: pnpm ist nicht installiert; eine globale Installation hätte etwas außerhalb des Repos geändert. Soll pnpm später kommen?
3. **Vitest statt Jest** (Lernplattform nutzt Jest): einverstanden?
4. **TypeScript 6.0 statt 7** und **ESLint 9 statt 10**: typescript-eslint unterstützt TS nur bis <6.1, `eslint-plugin-react`/`jsx-a11y` ESLint nur bis 9. Alternative wäre oxlint (kann `noInlineConfig` nicht).
5. Supabase, Node-WebSocket-Server: weiterhin nur Vorschlag, gebaut wird hinter Interfaces mit lokalen Adaptern.
