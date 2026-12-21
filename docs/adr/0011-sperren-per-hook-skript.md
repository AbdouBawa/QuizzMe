# ADR-0011: Sperren per Hook-Skript, Wächterdateien nicht gesperrt

- **Status:** angenommen
- **Datum:** 2026-12-21
- **Entschieden von:** KI (Ticket T3, Vorgabe aus HANDOVER „Arbeitsregeln“)

## Kontext
Der Nutzer will, dass Linting nie übersprungen wird und dass das technisch erzwungen ist, nicht nur per Anweisung. Claude Code bietet dafür Hooks (Skripte, die vor und nach jedem Werkzeug-Aufruf laufen) und `permissions.deny`-Regeln.

## Entscheidung
Ein Node-Skript ohne Abhängigkeiten (`scripts/hooks/guard.mjs`) bedient drei Hooks: `PreToolUse` (blockiert mit Exit 2), `PostToolUse` (Lint und Typecheck der geänderten Datei, Fehler mit Exit 2 zurück) und `Stop` (alle Tests, Erinnerung an `docs/PROGRESS.md`, nie eine Schleife dank `stop_hook_active`).

- Die Ausnahmen des Inhalts-Blockers gelten **pro Muster**: `docs/`, `scripts/hooks/` und `_generated/` sind ganz ausgenommen. `packages/config/tests/` und `packages/config/eslint/base.mjs` nur von den Kommentar-Wörtern.
- Die Wächterdateien (`.claude/settings.json`, `scripts/hooks/**`) sind per Edit änderbar. Eine Sperre würde auch legitime Fehlerbehebungen verhindern. Stattdessen prüft ein Test die Einstellungen (Hooks da, keine Erlaubnis-Regeln), und `.husky/pre-push` lässt alle Tests vor dem Push laufen. Per Shell sind Änderungen an diesen Dateien gesperrt.
- Das Skript ist fail-open: bei kaputtem Skript oder unlesbarer Eingabe wird nichts blockiert.
- Der Typecheck läuft nach jeder TypeScript-Änderung für das ganze Repo, weil er gemessen nur etwa 1,5 Sekunden braucht (Grenze: 20 Sekunden).

## Alternativen
- `permissions.deny` allein: matcht nur Befehlsanfänge, `-nm` oder `sh -c` umgehen es. Bleibt als zweite Schicht.
- Shell-Skripte mit `jq`: abhängig vom System, schwerer zu testen. Node mit Vitest-Tests ist portabler.
- Wächterdateien komplett sperren: macht Fehlerbehebung unmöglich.

## Folgen
Die Befehls-Sperren sind Mustererkennung und lassen sich mit Absicht umgehen (`eval`, Variablen). Das Sicherheitsnetz dahinter sind ESLint (`noInlineConfig`), die Konfigurations-Tests und die Git-Hooks. Jede neue Sperre braucht je einen Testfall für „blockiert“ und „erlaubt“.
