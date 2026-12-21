# QuizzMe: Fortschritt

Dieses Dokument ist der aktuelle Arbeitsstand. Eine neue Sitzung liest zuerst `docs/HANDOVER.md`, dann diese Datei.

Stand: 2026-12-21

## Erledigt

- Prototyp (vorherige Sitzung), Quellen in `docs/prototype/`.
- `docs/HANDOVER.md` gelesen, Lernplattform (`../uni/lernplattform`) zum Vergleich gelesen.
- Schritt 2: `docs/ARCHITECTURE.md` (Ordnerstruktur, Quiz-Schnittstelle getrennt in Logik/Ansicht, Ports und Adapter, Vergleich zur Lernplattform). Tickets in `docs/TICKETS.md`.
- **Stack auf Next.js umgestellt** (Entscheidung des Nutzers, 2026-12-21): eine Next-App (App Router) + MUI + next-intl, Deploy-Ziel Vercel + Supabase per git push, kein eigener Spielserver; Duell maßgeblich über Route Handlers + Realtime. HANDOVER (Technik), ARCHITECTURE und TICKETS angepasst. Mit Vite war noch nichts gebaut.
- Recherche fertig: `docs/research/claude-code-setup.md`, `docs/research/karpathy-pocock.md`, `docs/research/m3-expressive-mui.md` (Ergebnis: bei MUI bleiben, M3-Tokens selbst ins Theme, Formen/Federn/FAB-Menü/Wavy-Progress über die Wrapper-Schicht).

## In Arbeit

- T1+T2 (Gerüst und Linting) per Subagent, Plan wird auf Next.js umgestellt.

## Als Nächstes

Tickets T1–T8 in `docs/TICKETS.md`, der Reihe nach. T5 beginnt erst, wenn T4 (alle Sperren getestet) fertig ist.

## Offene Fragen an den Nutzer

Keine davon blockiert die Arbeit; bis zur Antwort gilt jeweils der erste Vorschlag.

1. **Vitest statt Jest** (Lernplattform nutzt Jest): einverstanden?
2. **TypeScript 6.0 statt 7** und **ESLint 9 statt 10**: typescript-eslint und eslint-config-next unterstützen TS nur bis <6.1, `eslint-plugin-react`/`jsx-a11y` ESLint nur bis 9. Alternative wäre oxlint (kann `noInlineConfig` nicht).
3. Kein Monorepo mehr: Mit Next und ohne eigenen Spielserver reicht eine App im Root (einfacher für Vercel). Grenzen zieht der Linter.
4. Supabase und der Realtime-Ansatz (Broadcast, Route Handlers maßgeblich): weiterhin nur Vorschlag, gebaut wird hinter Interfaces mit lokalen Adaptern.
