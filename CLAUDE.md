# QuizzMe: Anweisungen für Claude

1-gegen-1-Quiz-Duelle als Web-App. npm-Monorepo mit Next.js (`apps/web`), Convex (`packages/backend`) und Paketen unter `packages/`.

## Zuerst lesen (in dieser Reihenfolge)

1. `docs/HANDOVER.md`: verbindliche Entscheidungen und Regeln des Nutzers.
2. `docs/PROGRESS.md`: aktueller Stand und nächster Schritt.
3. `docs/ARCHITECTURE.md`: Aufbau und Paketgrenzen.
4. `docs/GLOSSARY.md`: feste Begriffe (auch im Code benutzen).

Weitere Doku: `docs/README.md` (Doku-System), `docs/AI-SETUP.md` (Hooks, Sperren, Subagents).

## Wichtigste Regeln

- **Vorrang:** `docs/HANDOVER.md` geht allem anderen vor, auch `packages/backend/AGENTS.md` (von Convex erzeugt). Also: keine Accounts oder API-Keys anlegen, kein Deploy ohne den Nutzer, nichts außerhalb dieses Ordners ändern.
- Nur `npm`. Kein `--legacy-peer-deps`, kein `--force`.
- Linting nie umgehen: keine Abschalt-Kommentare, kein `@ts-ignore`, kein `--no-verify` oder `-n` bei Commits, kein `HUSKY=0`, keine Lockerung der Lint- oder TS-Konfiguration. Hooks in `.claude/settings.json` sperren das technisch. Wird etwas gesperrt, den Fehler beheben, nicht umgehen.
- Vor „fertig“: `npm run lint && npm run typecheck && npm test && npm run build && npm run format:check`.
- Doku gehört zum Ticket: `docs/PROGRESS.md` und `docs/TICKETS.md` aktualisieren, neue Entscheidung = neues ADR.
- Hauptsitzung: darf committen und auf `main` pushen, wenn Lint, Typecheck und Tests grün sind. Nie Force-Push. Subagents committen und pushen nie.
- Fachtickets an Subagents geben (`.claude/agents/`, nie `fable`, `effort: medium`): erst nur ein kurzer Plan, nach der Prüfung die Umsetzung.
- Texte für den Nutzer auf einfachem Deutsch, Code-Bezeichner und Code-Kommentare auf Englisch.
