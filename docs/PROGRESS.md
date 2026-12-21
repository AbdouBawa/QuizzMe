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

- Nichts. Übergabe an eine neue Sitzung bei ~179k Tokens Kontext (gemessen mit `get_usage`).

## Übergabe-Hinweise für die nächste Sitzung

- Code gibt es noch keinen. Ein Subagent hatte einen **Vite**-Plan für T1+T2, der durch die Umstellung auf Next.js hinfällig ist. Neu planen lassen (Ablauf: Plan → Advisor → derselbe Agent setzt um).
- Brauchbare Befunde aus dem alten Plan (mit `npm view` geprüft): `eslint-plugin-unicorn` **65.0.1** nehmen (ab 66 verlangt es ESLint ≥10.4); `eslint-plugin-react` 7.37.5 und `jsx-a11y` 6.10.2 nur bis ESLint 9; `eslint-config-next` 16.5.3 und `typescript-eslint` 8.76 verlangen TypeScript <6.1 → TypeScript 6.0.3. `next-intl` 4.17, `@mui/material-nextjs` 9.6 (braucht `@emotion/cache`, `@emotion/server`), Next 16.5.3, React 19.3.
- Falle in der ESLint flat config: Zwei Blöcke mit `no-restricted-imports` für dieselbe Datei überschreiben sich (der spätere gewinnt). Muster je Ordner in einem Helfer zusammenbauen, sodass jede Datei genau einen kombinierten Regelsatz bekommt. Ein Test (`tests/lint-config.test.ts`) prüft mit `ESLint.calculateConfigForFile`, dass die Grenzregeln für Beispielpfade aktiv sind.
- Hex-Farben-Regel eng halten: `^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$` (i), ausgenommen `src/ui/theme/**`.
- Hooks (aus `docs/research/claude-code-setup.md`): stdin hat `tool_name`, `tool_input` (Bash: `command`; Write: `file_path`, `content`; Edit: `file_path`, `old_string`, `new_string`). Exit 2 blockiert (stderr an Claude). Stop-Hook: bei `stop_hook_active` sofort `exit 0`. Hook-Änderungen in `.claude/settings.json` greifen ohne Neustart; Hooks gelten auch für Subagents. `autoMode`/`defaultMode` wirken nicht aus Projekt-Settings und kommen ohnehin nur als Vorschlag in die Doku.
- Sperren-Tests (T4): Der `-n`-Blocker darf nur bei `git commit` greifen (auch `-nm`, `-an`), nicht bei `head -n`. Auch `HUSKY=0` und `git config core.hooksPath` abdecken. Der Inhalts-Blocker für `eslint-disable`/`@ts-ignore` braucht Ausnahmen für `docs/`, das Hook-Skript und dessen Tests. Jede Sperre zweifach testen (Skript direkt mit stdin-JSON und echter Tool-Aufruf), Befehl und Ergebnis hier festhalten.
- Kontext: Der Systemprompt dieser Umgebung kostet ~70k Tokens. Fachtickets an Subagents geben, die eigene Sitzung schlank halten, nach jedem Ticket `get_usage` prüfen.

## Als Nächstes

Tickets T1–T8 in `docs/TICKETS.md`, der Reihe nach. T5 beginnt erst, wenn T4 (alle Sperren getestet) fertig ist.

## Offene Fragen an den Nutzer

Keine davon blockiert die Arbeit; bis zur Antwort gilt jeweils der erste Vorschlag.

1. **Vitest statt Jest** (Lernplattform nutzt Jest): einverstanden?
2. **TypeScript 6.0 statt 7** und **ESLint 9 statt 10**: typescript-eslint und eslint-config-next unterstützen TS nur bis <6.1, `eslint-plugin-react`/`jsx-a11y` ESLint nur bis 9. Alternative wäre oxlint (kann `noInlineConfig` nicht).
3. Kein Monorepo mehr: Mit Next und ohne eigenen Spielserver reicht eine App im Root (einfacher für Vercel). Grenzen zieht der Linter.
4. Supabase und der Realtime-Ansatz (Broadcast, Route Handlers maßgeblich): weiterhin nur Vorschlag, gebaut wird hinter Interfaces mit lokalen Adaptern.
