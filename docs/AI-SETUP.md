# KI-Setup: Sperren, Hooks und Helfer-Agents

Dieses Dokument erklärt in einfachen Worten, wie die KI in diesem Projekt an der Leine gehalten wird. Die Regeln selbst stehen in `docs/HANDOVER.md`. Hier steht, wie sie technisch erzwungen werden. Beschlossen in T3, getestet in T4 (Ergebnisse in `docs/PROGRESS.md`).

## Die Bausteine

| Baustein | Datei | Was er tut |
|---|---|---|
| Anweisungen | `CLAUDE.md` | Kurze Regeln und die Lesereihenfolge der Doku. Claude liest sie bei jedem Start. |
| Einstellungen | `.claude/settings.json` | Nur Hooks, Verbotsregeln (`deny`), die Umgebungsvariable für Subagents und das Kontextlimit. Keine Erlaubnis-Regeln. |
| Hook-Skript | `scripts/hooks/guard.mjs` | Prüft jeden Werkzeug-Aufruf der KI vorher (`pre`) und nachher (`post`) und beim „Fertig“ (`stop`). |
| Helfer-Agents | `.claude/agents/*.md` | Feste Rollen: `implementer` (sonnet), `test-writer` (sonnet), `researcher` (opus). Alle mit `effort: medium`. |
| Doku-Prüfung | `npm run lint:docs` | Markdown-Lint und Link-Check, läuft als Teil von `npm run lint`. |
| Git-Hooks | `.husky/pre-commit`, `.husky/pre-push` | Vor dem Commit: Typecheck und Lint der geänderten Dateien. Vor dem Push: alle Tests. |

## Was die Hooks tun

Ein Hook ist ein kleines Programm, das Claude Code selbst bei bestimmten Ereignissen startet. Die KI kann es nicht „überreden“. Beendet es sich mit Code 2, wird die Aktion gestoppt und die Begründung geht an die KI.

**Vorher (PreToolUse), blockiert mit Code 2:**

- Befehle (Bash): `--no-verify`, `git commit -n` (auch `-nm`, `-an`), `HUSKY=0`, Änderungen an `core.hooksPath`, `npm install` mit `--legacy-peer-deps` oder `--force`, Force-Push, und Schreiben in Lint-, TypeScript-, husky- oder Hook-Dateien per Shell (`sed -i`, `>`, `tee`, `mv`, `rm`, `cp` auf diese Dateien).
- Dateiinhalt (Edit/Write): Abschalt-Kommentare für ESLint und oxlint, `@ts-ignore`, `@ts-nocheck`, `@ts-expect-error` ohne Begründung (mindestens 10 Zeichen), `noInlineConfig: false`, `ignoreBuildErrors`, `ignoreDuringBuilds`, `strict: false`.
- Ausnahmen (jeweils nur dort, wo diese Wörter legitim vorkommen): `docs/`, `scripts/hooks/` und `**/_generated/` sind von allem ausgenommen. `packages/config/tests/` und `packages/config/eslint/base.mjs` sind nur von den Kommentar-Wörtern ausgenommen, `noInlineConfig: false`, `strict: false` und die Build-Optionen bleiben dort gesperrt.

**Nachher (PostToolUse):** Nach jedem Edit/Write läuft oxlint und ESLint auf der geänderten Datei, bei TypeScript-Dateien zusätzlich der Typecheck (zusammen etwa 3 Sekunden). Bei Markdown läuft markdownlint. Fehler gehen mit Code 2 an die KI zurück.

**Beim Beenden (Stop):** Sind Dateien geändert, laufen alle Tests (`npm test`). Außerdem kommt eine Erinnerung, wenn Code geändert wurde, aber `docs/PROGRESS.md` nicht. Der Hook läuft nie in einer Schleife: sobald Claude Code ihm meldet, dass er schon einmal eingegriffen hat (`stop_hook_active`), lässt er die KI stoppen. Bei einem sauberen Git-Stand läuft nichts.

**Wichtig:** Ist das Skript selbst kaputt oder bekommt es unlesbare Eingaben, blockiert es nichts (Fail-open), damit eine Sitzung nie festhängt. Die Tests in `scripts/hooks/tests/` fangen solche Fehler ab.

## Ehrliche Grenzen

Die Befehls-Sperren erkennen Muster im Text. Wer sie mit Absicht austrickst (Variablen, `eval`, eigene Skripte), kommt vorbei. Das echte Sicherheitsnetz sind die anderen Schichten: ESLint mit `noInlineConfig` (Abschalt-Kommentare wirken nicht), das Test-Paket, das die Lint-Konfiguration auf Lockerung prüft, der Hook vor dem Commit, der Hook vor dem Push (alle Tests) und der Test `scripts/hooks/tests/guard-misc.test.ts`, der `.claude/settings.json` prüft (Hooks vorhanden, keine Erlaubnis-Regeln). Die Guard-Dateien selbst dürfen mit Edit bearbeitet werden, damit Fehler behebbar bleiben. Wer sie schwächt, lässt die Tests scheitern.

## Subagents und Modelle

- Die Hauptsitzung wählt der Nutzer (Opus 5.5, `high`, in VS Code).
- Helfer-Agents haben ein festes `model` und `effort: medium` in der Kopfzeile ihrer Datei.
- `.claude/settings.json` setzt `CLAUDE_CODE_SUBAGENT_MODEL=sonnet` als Standard.
- **Reihenfolge laut offizieller Doku** (https://code.claude.com/docs/en/sub-agents, „Choose a model“): 1. der `model`-Parameter, den Claude beim Start eines Subagents mitgibt, 2. das Feld `model` in der Agent-Datei, 3. `CLAUDE_CODE_SUBAGENT_MODEL`, 4. das Modell der Hauptsitzung. Die Variable überschreibt also **kein** explizit gesetztes Modell. Sie gilt nur für Subagents ohne eigenes `model` und ändert nicht die eingebauten Agents Explore und Plan. Erst `CLAUDE_CODE_SUBAGENT_MODEL_FORCE=1` würde alles erzwingen. Das ist hier bewusst **nicht** gesetzt.
- Nie `fable`, nie `CLAUDE_CODE_EFFORT_LEVEL` (überschreibt jeden Effort-Wert).

## Kontextgrenze

`"autoCompactWindow": 233000` in `.claude/settings.json`: Claude Code fasst den Verlauf automatisch zusammen, ungefähr bei 200k Tokens (laut HANDOVER liegt die Zusammenfassung etwa 33k vor dem eingestellten Wert). Laut Doku darf der Schlüssel in jeder Settings-Datei stehen und ist mindestens 100000. Stellt der Nutzer `/autocompact` selbst ein, gilt dessen Wert für das gewählte Modell vor dieser Datei.

## Vorschlag, nicht aktiv: Erlaubnisliste

Nach HANDOVER dürfen in `.claude/settings.json` keine Erlaubnis-Regeln stehen. Wer weniger Rückfragen will, kann dies in die **persönliche** Datei `.claude/settings.local.json` (ist in `.gitignore`) oder `~/.claude/settings.json` eintragen. Das ist nur ein Vorschlag:

```json
{
  "permissions": {
    "allow": [
      "Bash(npm run lint)",
      "Bash(npm run lint:fast)",
      "Bash(npm run typecheck)",
      "Bash(npm test)",
      "Bash(npm run test *)",
      "Bash(npm run build)",
      "Bash(npm run format:check)",
      "Bash(git status *)",
      "Bash(git diff *)",
      "Bash(git log *)"
    ]
  }
}
```

## Vorschlag, nicht aktiv: Auto Mode

Der Auto Mode lässt einen Prüfer im Hintergrund entscheiden, welche Aktionen ohne Rückfrage laufen. Laut Doku (Abschnitt „Fix a setting that is ignored“ in den Settings) wirkt `permissions.defaultMode: "auto"` **nicht** aus Projekt-Einstellungen, nur aus der Nutzer-Datei oder per `--permission-mode auto`. Deshalb gehört er nicht ins Repo. Vorschlag für die Nutzer-Datei `~/.claude/settings.json`, nur nach bewusster Entscheidung des Nutzers:

```json
{
  "permissions": { "defaultMode": "auto" },
  "autoMode": {
    "environment": ["Das ist ein privates Hobby-Repo. Pushen nur nach origin/main, nie deployen."]
  }
}
```

Die Hooks und die `deny`-Regeln gelten auch im Auto Mode.

## Neue Sperre hinzufügen

1. Regel in `scripts/hooks/bash-rules.mjs` oder `content-rules.mjs` ergänzen.
2. Je einen Testfall für „blockiert“ und für „erlaubt“ in `scripts/hooks/tests/` ergänzen.
3. `npm test` laufen lassen, Ergebnis in `docs/PROGRESS.md` festhalten.
