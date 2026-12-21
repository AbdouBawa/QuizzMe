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

- Befehle (Bash): `--no-verify` (auch abgekürzt wie `--no-veri` oder mit Anführungszeichen wie `--no-"verify"`), `git commit -n` (auch `-nm`, `-an`), `HUSKY=0`, Setzen oder Löschen von `core.hooksPath` (auch per `git -c` oder `GIT_CONFIG_*`), npm mit `--legacy-peer-deps` oder `--force` (auch abgekürzt, als `npm_config_…`-Variable oder per `npm config set`), Force-Push. Außerdem Schreiben, Löschen, Verschieben, Zurücksetzen und `chmod` von geschützten Dateien per Shell: `>`, `>>`, `tee`, `sed -i`, `cp`, `mv`, `rm`, `chmod`, `dd`, `git rm`, `git mv`, `git checkout … --`, `git restore` (nur `--staged` ist erlaubt) und Einzeiler wie `node -e "…writeFileSync('.husky/…')"`. Geschützt sind: ESLint-, oxlint-, markdownlint- und TypeScript-Konfiguration, `packages/config/eslint/`, `.husky/`, `.claude/settings*.json`, `scripts/hooks/`, `.npmrc`, `.git/config`, `.git/hooks/` und die Ordner, die sie enthalten.
- Die Befehls-Prüfung arbeitet mit Wörtern statt mit reinem Text. Lesen und Suchen bleiben erlaubt: `git config core.hooksPath` (nur lesen), `rg core.hooksPath docs`, `grep -rn "HUSKY=0" docs`, `echo` ohne Umleitung und Commit-Nachrichten wie `git commit -m "add --no-verify docs"`.
- Dateiinhalt (Edit/Write): Abschalt-Kommentare für ESLint und oxlint, `@ts-ignore`, `@ts-nocheck`, `@ts-expect-error` ohne Begründung (mindestens 10 Zeichen), `noInlineConfig: false`, `ignoreBuildErrors`, `ignoreDuringBuilds`, `strict: false`.
- Geschützte Konfiguration (Edit/Write, `scripts/hooks/protected-rules.mjs`): Der Guard vergleicht die Datei vorher und nachher. Gesperrt ist, was lockert: Regeln auf `off`, `warn`, `allow` oder Stufe 0/1 stellen oder ganz entfernen, `reportUnusedDisableDirectives` oder `noInlineConfig` lockern, neue Ignore-Listen oder neue Einträge darin, strenge TypeScript-Optionen auf `false` setzen oder entfernen, `extends` entfernen, `skipLibCheck` neu einschalten, `exit`, `|| true` oder entfernte `npm`-Zeilen in `.husky/`, `process.exit(0)` in `scripts/hooks/`, und in `.claude/settings*.json` entfernte oder geänderte Guard-Hooks, entfernte `deny`-Regeln, neue `allow`-Regeln, `defaultMode` und `disableAllHooks`. Was nur verschärft (neue Regel mit `"error"`, neue Grenze, neue strenge Option, neuer Schritt im Git-Hook, neue `deny`-Regel), geht durch. Für alles andere: den Nutzer fragen.
- Ausnahmen (jeweils nur dort, wo diese Wörter legitim vorkommen): `docs/`, `scripts/hooks/` und `**/_generated/` sind von den Inhalts-Regeln ausgenommen (die Regeln für geschützte Konfiguration gelten trotzdem, außer für `scripts/hooks/tests/`). Alle `*.md`-Dateien, `packages/config/tests/` und `packages/config/eslint/base.mjs` sind nur von den Kommentar-Wörtern ausgenommen. Dateien außerhalb des Projekts (z. B. das Scratchpad) prüft der Guard nicht.

**Nachher (PostToolUse):** Nach jedem Edit/Write läuft oxlint und ESLint auf der geänderten Datei, bei TypeScript-Dateien zusätzlich der Typecheck (zusammen etwa 3 Sekunden). Bei Markdown läuft markdownlint. JSON-Dateien müssen gültiges JSON sein (`tsconfig*.json` darf Kommentare haben und wird übersprungen). Fehler gehen mit Code 2 an die KI zurück.

**Beim Beenden (Stop):** Sind Dateien geändert, laufen alle Tests (`npm test`). Außerdem kommt eine Erinnerung, wenn Code geändert wurde, aber `docs/PROGRESS.md` nicht. Der Hook läuft nie in einer Schleife: sobald Claude Code ihm meldet, dass er schon einmal eingegriffen hat (`stop_hook_active`), lässt er die KI stoppen. Bei einem sauberen Git-Stand läuft nichts.

**Wichtig:** Ist das Skript selbst kaputt oder bekommt es unlesbare Eingaben, blockiert es nichts (Fail-open), damit eine Sitzung nie festhängt. Die Tests in `scripts/hooks/tests/` fangen solche Fehler ab.

## Ehrliche Grenzen

Die Befehls-Sperren lesen die Befehlszeile wie eine Shell (Wörter, Anführungszeichen, Umleitungen), sind aber kein echter Shell-Parser. Wer sie mit Absicht austrickst, kommt weiterhin vorbei, zum Beispiel mit Variablen (`F=--no-verify; git commit $F`), mit einer eigenen Skript-Datei, die eine geschützte Datei überschreibt (`node mein-skript.mjs`), mit Einzeilern, die den Dateinamen zusammensetzen, mit `git apply`, `git reset --hard` oder `git stash`, mit npm-Befehlen wie `npm pkg set`, mit Interpretern, die ihr Skript über ein Heredoc bekommen (`python3 - <<EOF`), und mit Werkzeugen, die Dateien selbst schreiben (`npx prettier --write`, `find … -delete`). Befehle, die als Text in eine Shell geleitet werden (`echo … | sh`), prüft der Guard mit, aber nur einfache Fälle.

Auch die Prüfung der geschützten Konfiguration vergleicht nur Muster. Sie erkennt zum Beispiel nicht, wenn `files:` eines Blocks auf einen leeren Ordner zeigt, und prüft in `tsconfig*.json` weder `exclude` noch `checkJs`. Die Tests unter `packages/config/tests/` sind selbst nicht gesperrt, sie fallen aber beim Review auf. Ein neuer Grenzen-Block mit eigener `ignores`-Liste wird gesperrt (neue Ignore-Einträge), dafür den Nutzer fragen. Pfade werden ohne Groß- und Kleinschreibung verglichen (`.Husky/` zählt wie `.husky/`). In `.npmrc` sind `legacy-peer-deps`, `force`, `ignore-scripts` und `strict-peer-deps` gesperrt, in `.claude/settings.json` neue oder geänderte `env`-Einträge.

Das echte Sicherheitsnetz sind die anderen Schichten: ESLint mit `noInlineConfig` (Abschalt-Kommentare wirken nicht), `packages/config/tests/config-shape.test.ts` (alle Wächter-Regeln bleiben `error`), `packages/config/tests/pinned-config.test.ts` (die Git-Hooks, `lint-staged`, die npm-Skripte `lint`/`typecheck`/`test`, die strengen TypeScript-Optionen und die Guard-Hooks samt `deny`-Liste sind festgeschrieben), der Hook vor dem Commit, der Hook vor dem Push (alle Tests) und `scripts/hooks/tests/`. Die Guard-Dateien dürfen mit Edit bearbeitet werden, damit Fehler behebbar bleiben, aber nur so, dass die Tests grün bleiben.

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

1. Regel in `scripts/hooks/bash-rules.mjs` (Befehle), `write-targets.mjs` (Schreibziele), `content-rules.mjs` (Dateiinhalt) oder `protected-rules.mjs` (geschützte Konfiguration) ergänzen. Nach jeder Änderung einmal einen gesperrten und einen erlaubten Fall prüfen, z. B. `node scripts/hooks/guard.mjs pre` mit Hook-JSON auf stdin: Code 2 und Code 0. Ein kaputtes Guard-Skript sperrt nichts.
2. Je einen Testfall für „blockiert“ und für „erlaubt“ in `scripts/hooks/tests/` ergänzen.
3. `npm test` laufen lassen, Ergebnis in `docs/PROGRESS.md` festhalten.
