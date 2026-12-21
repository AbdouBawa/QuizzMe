# Claude-Code-Setup für QuizzMe: Recherche (Stand 2026-12-21)

Alle Angaben stammen aus der offiziellen Doku (Markdown-Versionen der Seiten).
Quellen:

- CLAUDE.md / Rules: https://code.claude.com/docs/en/memory.md
- Hooks: https://code.claude.com/docs/en/hooks.md und https://code.claude.com/docs/en/hooks-guide.md
- Settings: https://code.claude.com/docs/en/settings.md
- Permissions: https://code.claude.com/docs/en/permissions.md
- Auto Mode: https://code.claude.com/docs/en/permission-modes.md und https://code.claude.com/docs/en/auto-mode-config.md
- Subagents: https://code.claude.com/docs/en/sub-agents.md
- Skills: https://code.claude.com/docs/en/skills.md

## 1. CLAUDE.md

**Orte:** `./CLAUDE.md` oder `./.claude/CLAUDE.md` (Team, ins Git); `./CLAUDE.local.md` (persönlich, in `.gitignore`); `~/.claude/CLAUDE.md` (alle Projekte). Existiert nur eine `AGENTS.md`, wird sie stattdessen gelesen; sobald eine CLAUDE.md existiert, zählt nur diese (es sei denn, CLAUDE.md importiert AGENTS.md).

**Länge:** Ziel unter 200 Zeilen pro CLAUDE.md. Längere Dateien verbrauchen Kontext und senken die Befolgung. Teilspezifisches gehört in pfadgebundene Rules. Widersprüchliche Anweisungen werden womöglich beliebig aufgelöst, also regelmäßig ausmisten. `/doctor <pfad>` kann Dateien prüfen.

**Inhalt:** Dinge, die Claude nicht aus dem Code ableiten kann: Build-/Test-/Lint-Befehle, Konventionen, Fallstricke, Begründungen. Keine Verzeichnislisten oder Tech-Stack-Beschreibungen (das lässt sich aus dem Repo lesen). Mehrschrittige Abläufe gehören in Skills.

**@-Imports:** `@pfad/zur/datei` in der CLAUDE.md, relativ zur importierenden Datei, rekursiv bis maximal 4 Hops. Code-Spans und Codeblöcke werden nicht geparst; `` `@README.md` `` in Backticks bleibt Text. Beispiel: `Siehe @README.md und @package.json`. Importe werden komplett in den Kontext geladen, sparen also keine Tokens.

**Unterordner-CLAUDE.md:** CLAUDE.md oberhalb des Startverzeichnisses lädt beim Start; Dateien in Unterordnern (z. B. `packages/web/CLAUDE.md`) werden erst geladen, wenn Claude eine Datei in diesem Ordner liest/schreibt/editiert. Alle gefundenen Dateien werden zusammengefügt, nicht überschrieben.

**`.claude/rules/`:** Eine Markdown-Datei pro Thema (`testing.md`), rekursiv gefunden. Ohne Frontmatter laden sie beim Start; mit Frontmatter `paths:` nur, wenn Claude passende Dateien anfasst:

```markdown
---
paths:
  - "src/**/*.{ts,tsx}"
---
# React-Regeln
- Funktionskomponenten, keine Klassen.
```

Hinweis: Auto-Mode-Klassifikator liest nur beim Start geladene CLAUDE.md-Inhalte, nicht On-demand-Dateien.

## 2. Hooks

Quelle: hooks.md. Änderungen an Hooks in `.claude/settings.json` werden vom File-Watcher in der laufenden Sitzung übernommen (settings.md: "When edits take effect": gilt für `permissions` und `hooks`); `/hooks` ist nur ein Lese-Browser. Projekt-Hooks aus dem Repo erfordern, dass der Ordner als vertrauenswürdig bestätigt ist (Trust-Dialog). Ein kaputtes JSON in der Datei führt dazu, dass die Datei samt Hooks nicht greift (Settings Error); danach `/status` bzw. `claude doctor` prüfen.

### Schema

```json
{
  "hooks": {
    "<Event>": [
      {
        "matcher": "Bash",
        "hooks": [
          { "type": "command", "command": "${CLAUDE_PROJECT_DIR}/.claude/hooks/x.sh", "timeout": 30 }
        ]
      }
    ]
  }
}
```

- `matcher`: `"*"`/leer/fehlend = alles. Nur Buchstaben, Ziffern, `_`, `-`, Leerzeichen, `,`, `|` = exakte Namen (`"Edit|Write"`); sonst JavaScript-Regex. Bei SessionStart wird auf `startup|resume|clear|compact|fork` gematcht.
- Optional `"if": "Edit(*.ts)"` (Permission-Regel-Syntax, nur bei Tool-Events).
- `timeout` in Sekunden (Default 600 für command-Hooks).
- Skripte per `${CLAUDE_PROJECT_DIR}` referenzieren.

### stdin (JSON)

Gemeinsame Felder: `session_id`, `transcript_path`, `cwd`, `permission_mode`, `hook_event_name` (plus u. a. `model`, `effort`; in Subagents zusätzlich `agent_id`, `agent_type`).

| Event | zusätzliche Felder |
| :- | :- |
| PreToolUse | `tool_name`, `tool_input`, `tool_use_id` |
| PostToolUse | `tool_name`, `tool_input`, `tool_response`, `tool_use_id`, `duration_ms` |
| Stop | `stop_hook_active`, `last_assistant_message`, `background_tasks`, `session_crons` |
| SubagentStop | `stop_hook_active`, `agent_id`, `agent_type`, `agent_transcript_path`, `last_assistant_message` |
| SessionStart | `source` (`startup`/`resume`/`clear`/`compact`/`fork`), optional `model`, `agent_type`, `session_title` |

`tool_input` je Tool:

- **Bash**: `command`, optional `description`, `timeout`, `run_in_background`
- **Write**: `file_path` (immer absolut), `content`
- **Edit**: `file_path` (absolut), `old_string`, `new_string`, `replace_all`
- **Read**: `file_path`, `offset`, `limit`
- **MultiEdit**: in hooks.md nicht als Tool dokumentiert; die Permissions-Doku nennt es nur "legacy `MultiEdit`". Ein `edits`-Feld ist in der Doku nicht belegt. Für Edits daher auf `Edit|Write` matchen und nicht auf MultiEdit verlassen; defensiv im Skript die Pfade auch mit `jq` aus `.tool_input.file_path` lesen. Nicht verifiziert: Form von `edits`.

PostToolUse-`tool_response` ist toolabhängig (Write z. B. `{"filePath": ..., "type": "create"}`).

### Exit-Code-Semantik

- **0**: Erfolg; stdout wird als JSON geparst, falls es genau ein JSON-Objekt ist. Klartext-stdout sieht Claude nur bei UserPromptSubmit, UserPromptExpansion, SessionStart, PostModelSwitch.
- **2**: blockierender Fehler, stderr ist der Grund und geht an Claude. Wirkung je Event:
  - PreToolUse: Tool-Aufruf wird blockiert
  - PostToolUse: Tool lief schon, stderr wird Claude gezeigt (kein Rollback)
  - Stop/SubagentStop: Claude darf nicht stoppen und arbeitet weiter
  - SessionStart: stderr nur an den Nutzer
- **andere Codes**: nicht blockierend, Aktion läuft weiter (Fehler nur im Log/Transcript).
- Pro Hook entweder nur Exit-Codes ODER Exit 0 + JSON verwenden, nicht mischen. Bei Exit 2 wird JSON für Entscheidungen ignoriert/nachrangig. Auf stdout darf bei JSON nichts anderes stehen (z. B. Echo aus Shell-Profilen).

### JSON-Ausgabe

PreToolUse (neu, in `hookSpecificOutput`; top-level `decision`/`reason` sind dort deprecated):

```json
{
  "hookSpecificOutput": {
    "hookEventName": "PreToolUse",
    "permissionDecision": "deny",
    "permissionDecisionReason": "Begründung für Claude"
  }
}
```

Werte: `allow`, `deny`, `ask`, `defer`; bei mehreren Hooks gilt `deny` > `defer` > `ask` > `allow`. Exit 2 wirkt wie `deny`. PostToolUse/Stop: top-level `{"decision":"block","reason":"..."}` (bei Stop verhindert es das Beenden; bei PostToolUse hängt es den Grund neben das Ergebnis). Alternativ `hookSpecificOutput.additionalContext`.

### Beispiele für QuizzMe

Annahme: `jq` ist installiert; Skripte unter `.claude/hooks/` sind ausführbar (`chmod +x`).

**settings.json (Gesamtgerüst):**

```json
{
  "hooks": {
    "SessionStart": [
      {
        "matcher": "startup|resume|clear|compact",
        "hooks": [
          { "type": "command", "command": "${CLAUDE_PROJECT_DIR}/.claude/hooks/session-start.sh" }
        ]
      }
    ],
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [
          { "type": "command", "command": "${CLAUDE_PROJECT_DIR}/.claude/hooks/pre-bash.sh" }
        ]
      },
      {
        "matcher": "Edit|Write",
        "hooks": [
          { "type": "command", "command": "${CLAUDE_PROJECT_DIR}/.claude/hooks/pre-edit.sh" }
        ]
      }
    ],
    "PostToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          { "type": "command", "command": "${CLAUDE_PROJECT_DIR}/.claude/hooks/post-edit.sh", "timeout": 120 }
        ]
      }
    ],
    "Stop": [
      {
        "hooks": [
          { "type": "command", "command": "${CLAUDE_PROJECT_DIR}/.claude/hooks/stop-tests.sh", "timeout": 300 }
        ]
      }
    ]
  }
}
```

**pre-bash.sh** (Bash-Befehle blockieren, Exit 2; stderr geht an Claude):

```bash
#!/usr/bin/env bash
input=$(cat)
cmd=$(jq -er '.tool_input.command // ""' <<<"$input") || { echo "Hook-Eingabe nicht lesbar" >&2; exit 2; }
if grep -Eq -- '--no-verify|git push[^|;&]*--force|git reset --hard|rm -rf /' <<<"$cmd"; then
  echo "Blockiert: gefährlicher oder Hook-umgehender Befehl. Bitte anders lösen." >&2
  exit 2
fi
exit 0
```

**pre-edit.sh** (Edit/Write-Inhalt prüfen, JSON-Variante mit deny; `new_string` bei Edit, `content` bei Write):

```bash
#!/usr/bin/env bash
input=$(cat)
file=$(jq -r '.tool_input.file_path // ""' <<<"$input")
text=$(jq -r '.tool_input.content // .tool_input.new_string // ""' <<<"$input")
if grep -Eq '@ts-ignore|@ts-nocheck|eslint-disable' <<<"$text"; then
  jq -n --arg r "Keine ts-ignore/eslint-disable Kommentare in $file. Fehler beheben statt unterdrücken." \
    '{hookSpecificOutput:{hookEventName:"PreToolUse",permissionDecision:"deny",permissionDecisionReason:$r}}'
  exit 0
fi
exit 0
```

**post-edit.sh** (Lint + Typecheck, Fehler per Exit 2 an Claude; Tool lief bereits):

```bash
#!/usr/bin/env bash
input=$(cat)
file=$(jq -r '.tool_input.file_path // ""' <<<"$input")
case "$file" in
  *.ts|*.tsx) ;;
  *) exit 0 ;;
esac
cd "$CLAUDE_PROJECT_DIR" || exit 0
out=$( { npx eslint "$file" && npx tsc --noEmit; } 2>&1 ) || { echo "$out" | head -60 >&2; exit 2; }
exit 0
```

(Bei npm workspaces ggf. `npx tsc --noEmit -p <workspace>`.)

**stop-tests.sh** (Tests vor "fertig", Endlosschleife vermeiden):

```bash
#!/usr/bin/env bash
input=$(cat)
# Läuft Claude schon wegen eines Stop-Hooks weiter, nicht erneut blockieren.
[ "$(jq -r '.stop_hook_active // false' <<<"$input")" = "true" ] && exit 0
cd "$CLAUDE_PROJECT_DIR" || exit 0
out=$(npm test --silent 2>&1) || { echo "Tests schlagen fehl:
$(echo "$out" | tail -40)" >&2; exit 2; }
exit 0
```

Doku: `stop_hook_active` ist `true`, wenn Claude schon wegen eines Stop-Hooks weiterläuft. Zusätzlich gibt es eine Sicherung: nach 8 aufeinanderfolgenden Stop-Fortsetzungen beendet Claude Code den Zug selbst (Zähler wird bei jedem Tool-Aufruf zurückgesetzt; `CLAUDE_CODE_STOP_HOOK_BLOCK_CAP`).

**session-start.sh** (Kontext für Claude; bei SessionStart wird Klartext-stdout oder `additionalContext` übernommen):

```bash
#!/usr/bin/env bash
branch=$(git -C "$CLAUDE_PROJECT_DIR" branch --show-current 2>/dev/null)
jq -n --arg c "Branch: $branch. Befehle: npm run lint, npm run typecheck, npm test." \
  '{hookSpecificOutput:{hookEventName:"SessionStart",additionalContext:$c}}'
```

### Subagents und SubagentStop

- PreToolUse/PostToolUse aus Settings-Dateien laufen **auch bei Tool-Aufrufen von Subagents**; die Eingabe enthält dann `agent_id`/`agent_type`. Hooks in Subagent-Frontmatter gelten nur, solange dieser Subagent aktiv ist; ein dort deklarierter `Stop` wird zu `SubagentStop`.
- Ja, es gibt einen **SubagentStop**-Hook (Exit 2 verhindert das Beenden des Subagents; Felder siehe Tabelle).

## 3. Settings und Permissions

**Dateien:** `~/.claude/settings.json` (Nutzer, alle Projekte), `.claude/settings.json` (geteilt, ins Git), `.claude/settings.local.json` (persönlich, nur dieses Projekt, von Claude Code aus Git ausgeschlossen; selbst angelegt: in `.gitignore` eintragen). Vorrang: Managed > `--settings` > local > shared > user. Listen wie `permissions.allow` werden zusammengeführt. Strikt JSON (keine Kommentare, keine Trailing Commas). Geteilte `allow`-Regeln greifen erst nach Trust des Ordners; `deny`/`ask` sofort.

**`permissions` (Beispiele, Syntax laut Doku):**

```json
{
  "permissions": {
    "deny": [
      "Read(./.env)",
      "Read(./.env.*)",
      "Bash(git commit --no-verify:*)",
      "Bash(git push --force *)"
    ]
  }
}
```

- Bash: `Bash(npm run *)` (Leerzeichen vor `*` ist Teil der Regel; `Bash(ls *)` trifft `ls`, aber nicht `lsof`). `:*` am Ende ist äquivalent zu `" *"` (`Bash(ls:*)` = `Bash(ls *)`), wird nur am Ende erkannt. Deny gewinnt immer gegen Allow. Argument-Muster sind fragil (Optionen können umgestellt werden): `--no-verify` kann z. B. auch vor dem Subcommand stehen, also zusätzlich den PreToolUse-Hook nutzen.
- Dateien: `Read(./.env)`, `Edit(docs/**)`. Pfade: `//abs`, `~/`, `/relativ-zum-Projekt`, `./`. `Write` zählt als `Edit`; `Grep`/`Glob` über `Read`-Regeln.
- Ein bloßer Tool-Name im deny (`Bash`) entfernt das Tool ganz aus Claudes Kontext.

**Auto Mode (nur beschrieben, nicht eingetragen):** Permission-Modus, in dem ein Klassifikator-Modell jede Aktion prüft, statt dich zu fragen; riskante/irreversible Aktionen werden blockiert (z. B. `curl | bash`, Force-Push, `git reset --hard`, Prod-Deploys). Ab v2.1.283 Startmodus in interaktiven Terminal-/VS-Code-Sitzungen. Aktivieren: `claude --permission-mode auto`, `Shift+Tab`, oder `permissions.defaultMode: "auto"` in User- oder Managed-Settings (in Projekt-/Local-Settings wirkungslos). Konfiguration über `autoMode` (nur aus `~/.claude/settings.json`, Managed oder `--settings`, nicht aus Projekt-Settings) mit den Listen `environment` (vertraute Infrastruktur, Prosa), `allow`, `soft_deny`, `hard_deny`; `"$defaults"` in jede Liste aufnehmen, sonst gehen die Standardregeln verloren. `claude auto-mode defaults` zeigt die Defaults, `/auto-mode-setup` erzeugt Entwürfe. Breite Allow-Regeln (`Bash(*)`, `Bash(python*)`) werden im Auto Mode verworfen, enge (`Bash(npm test)`) bleiben; deny/ask-Regeln gelten weiter. Fallback: nach 3 Blockaden in Folge oder 20 insgesamt kehrt Claude zum Nachfragen zurück.

**Allowlist (nur beschrieben):** `permissions.allow` mit festen Mustern, z. B. `Bash(npm run lint)`, `Bash(npm test *)`; alles Nicht-Gelistete fragt nach (oder wird abgelehnt). Wir tragen keine ein.

## 4. Subagents

Datei `.claude/agents/<name>.md` (Projekt) oder `~/.claude/agents/` (global); Markdown mit YAML-Frontmatter, der Body ist der System-Prompt. Nur `name` und `description` sind Pflicht; mehrteilige Felder in camelCase; unbekannte Felder werden stillschweigend ignoriert. Änderungen erkennt Claude Code binnen Sekunden; Verwaltung mit `/agents`.

```markdown
---
name: code-reviewer
description: Prüft Änderungen auf Fehler und Konventionen. Nach größeren Edits verwenden.
tools: Read, Grep, Glob
model: sonnet
effort: medium
---
Du bist Reviewer. Gib konkrete, knappe Hinweise.
```

Felder: `name`, `description`, `tools` (sonst alle geerbt), `disallowedTools`, `model` (`sonnet`/`opus`/`haiku`/`fable`/volle Modell-ID/`inherit`), `effort` (`low`/`medium`/`high`/`xhigh`/`max`), `permissionMode`, `maxTurns`, `skills`, `mcpServers`, `hooks`, `memory` (`user`/`project`/`local`), `background`, `isolation` (`worktree`), `omitClaudeMd`, `autoCompactWindow`, `initialPrompt`, `color`, `experimental`. Modellauswahl-Reihenfolge: Aufruf-Parameter, Frontmatter, `CLAUDE_CODE_SUBAGENT_MODEL`, Modell der Hauptsitzung. Projekt-Hooks im Frontmatter laden erst nach Folder-Trust.

## 5. Skills

`.claude/skills/<name>/SKILL.md` (Projekt, ins Git), `~/.claude/skills/` (persönlich). Frontmatter u. a.: `name`, `description` (entscheidet, wann geladen wird), `disable-model-invocation`, `user-invocable`, `allowed-tools`, `model`/`effort`, `context: fork`, `paths`. `SKILL.md` unter 500 Zeilen; Zusatzdateien daneben. Nur die Beschreibung ist ständig im Kontext, der Body lädt erst bei Nutzung.

Wann sinnvoll: für Abläufe/Checklisten, die du sonst immer wieder in den Chat kopierst (z. B. "neue Quiz-Frage-Komponente anlegen", Release-Checkliste). Faustregel der Doku: CLAUDE.md = Fakten und Konventionen, die immer gelten; Skill = Prozedur oder Referenz bei Bedarf; Subagent = getrennter Kontext mit eigenem Prompt (Review, Recherche). Für Aktionen mit Nebenwirkungen `disable-model-invocation: true` setzen.

## Empfehlung für QuizzMe

1. Schlanke CLAUDE.md (<200 Zeilen) mit Befehlen und Fallstricken, Details in `.claude/rules/*.md` mit `paths:`.
2. Hooks per Skript (PostToolUse Lint+Typecheck, PreToolUse Blocker, Stop-Tests mit `stop_hook_active`-Prüfung); Hard-Blocker zusätzlich als `permissions.deny`, da deny in jedem Modus gilt.
3. `settings.json` ins Git, persönliche Allowlist in `settings.local.json`.
