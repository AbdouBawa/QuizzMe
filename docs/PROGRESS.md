# QuizzMe: Fortschritt

Dieses Dokument ist der aktuelle Arbeitsstand. Eine neue Sitzung liest zuerst `docs/HANDOVER.md`, dann diese Datei.

Stand: 2026-12-21

## Erledigt

- Prototyp (vorherige Sitzung), Quellen in `docs/prototype/`.
- `docs/HANDOVER.md` gelesen, Lernplattform (`../uni/lernplattform`) zum Vergleich gelesen.

## In Arbeit

- Schritt 2: Architektur (`docs/ARCHITECTURE.md`).
- Recherche: Claude-Code-Setup (Anthropic), Ideen von Karpathy und Pocock, M3 Expressive und Abdeckung durch MUI.

## Als Nächstes

1. Repo-Gerüst (npm workspaces, Vite + React + TS strict, Vitest).
2. Linting und Regeln (ESLint flat config mit `noInlineConfig`, Grenzen zwischen Paketen, i18n-Regel).
3. KI-Setup und Hooks (`CLAUDE.md`, `.claude/settings.json` nur mit Hooks und deny-Regeln).
4. Jede Lint-Sperre mit einem absichtlichen Verstoß testen.
5. Tickets: Quiz-Kern, Flaggen-Quiz, Duell, Karte.

## Offene Fragen an den Nutzer

_(noch keine)_
