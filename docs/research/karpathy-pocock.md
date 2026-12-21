# KI-Coding-Ideen: Andrej Karpathy und Matt Pocock

Stand: 2026-12-21. Nur Ideensammlung, es wurde nichts heruntergeladen, installiert, ausgeführt oder geklont. Gelesen wurden Webseiten und Suchergebnisse.

Verlässlichkeit: Die Originalquellen (X-Posts, Videos, Transkripte) waren nicht abrufbar. Vieles stammt aus Sekundärquellen. Jede Idee ist daher mit einem Status markiert:
- **belegt**: steht in einer abgerufenen Seite, die der Person zugeordnet ist (z. B. Pococks eigenes GitHub-Repo).
- **sekundär**: nur über Zusammenfassungen Dritter gefunden.
- **nicht verifiziert**: widersprüchlich oder nur aus einer einzelnen, unsicheren Quelle.

## Andrej Karpathy

1. **"Keep AI on the leash": kleine, inkrementelle Änderungen statt riesiger Diffs.** Lieber enge Aufgaben, die man schnell prüfen kann. Diffs mit 1000 Zeilen werden zum Prüf-Engpass. Status: sekundär.
   Quelle: https://www.aol.com/keep-ai-leash-because-far-035005777.html, ergänzend https://huggingface.co/blog/fdaudens/karpathy-software-3
2. **Generierungs-Verifizierungs-Schleife so schnell wie möglich machen.** KI erzeugt, Mensch prüft; gute Oberflächen (Diffs, Previews, Tests, Logs) beschleunigen das Prüfen. Status: sekundär.
   Quelle: https://huggingface.co/blog/fdaudens/karpathy-software-3 (Zusammenfassung des Talks "Software Is Changing (Again)", Juni 2025)
3. **"Autonomy Slider" und Teilautonomie.** Die Autonomie pro Aufgabe nach Komplexität und Risiko einstellen, statt immer voll zu delegieren. Status: sekundär (der Hugging-Face-Beitrag nennt den Slider nicht, die Suchergebnisse schon).
   Quelle: https://latent.space/p/s3
4. **Context Engineering statt "Prompt Engineering".** Kontextfenster mit genau den passenden Informationen für den nächsten Schritt füllen; zu wenig oder falsch geformter Kontext verschlechtert das Ergebnis. Status: sekundär (Originalpost auf X nicht gesehen, Wortlaut über Simon Willison zitiert).
   Quelle: https://simonwillison.net/2025/jun/27/context-engineering/
5. **Vibe Coding vs. Agentic Engineering.** Vibe Coding: Code annehmen, ohne Diffs zu lesen. Agentic Engineering: Agents schreiben den Code, der Mensch bleibt Architekt, Reviewer und Entscheider und hält den Qualitätsanspruch. Karpathy schlug den Begriff Anfang 2026 vor. Status: sekundär (Osmani verlinkt den X-Post, zitiert ihn aber nicht).
   Quelle: https://addyosmani.com/blog/agentic-engineering/ (Post laut Osmani: https://x.com/karpathy/status/2019137879310836075)
6. **Tests und automatische Prüfung als Hebel.** Mit Tests kann ein Agent in einer Schleife selbst prüfen, ob er fertig ist. Dieser Punkt ist Osmanis Formulierung, nicht Karpathys. Karpathy sagt laut Sequoia-Interview-Kommentar nur, dass prüfbare Aufgaben am schnellsten besser automatisierbar werden. Status: sekundär.
   Quelle: https://addyosmani.com/blog/agentic-engineering/, https://philippdubach.com/posts/karpathys-software-3.0-playbook/
7. **"Denken kann man auslagern, Verstehen nicht."** Der Mensch bleibt verantwortlich und muss verstehen, was im Code steht. Status: sekundär (Zitat über Dubach aus dem Sequoia-Interview "AI Ascent", Mai 2026 kommentiert).
   Quelle: https://philippdubach.com/posts/karpathys-software-3.0-playbook/
8. **Agent-Code kritisch lesen.** Er funktioniert oft, ist aber aufgebläht, kopiert und brüchig; Design und Architektur gehören dem Menschen (Beispiel MenuGen: Konten per E-Mail verknüpft statt per ID). Status: sekundär.
   Quelle: https://philippdubach.com/posts/karpathys-software-3.0-playbook/
9. **Für Agents lesbar machen.** Doku, Konfiguration und Deployment so aufbauen, dass ein Agent sie ohne Klickerei nutzen kann. Status: sekundär.
   Quelle: https://philippdubach.com/posts/karpathys-software-3.0-playbook/
10. **Verschiebung der Arbeitsweise.** Laut einem zitierten Post (26.01.2026) ging er von etwa 80 % manuell auf etwa 80 % Agent-Code. Status: nicht verifiziert (Zitat aus mehreren SEO-Seiten, Originalpost nicht gesehen).
    Quelle: https://thenewstack.io/vibe-coding-is-passe/

Nicht gefunden: eine eigene CLAUDE.md oder Regeldatei von Karpathy. Dazu gibt es hier keine Aussage.

## Matt Pocock

Hauptquelle ist sein eigenes Skills-Repo (nur gelesen): https://github.com/mattpocock/skills

1. **Erst abgleichen, dann bauen ("grilling").** Skills `grill-me` und `grill-with-docs` interviewen vor jeder Änderung, bis alle Entscheidungszweige geklärt sind. Begründung im README: Die meisten Fehler entstehen durch Missverständnisse. Status: belegt.
   Quelle: https://github.com/mattpocock/skills
2. **Gemeinsame Sprache: `GLOSSARY.md` und ADRs.** Gleiche Begriffe, weniger Wortschwall, weniger Tokens. Der Skill `domain-modeling` hält beides aktuell. Status: belegt.
   Quelle: https://github.com/mattpocock/skills
3. **Feedback-Schleifen sind Pflicht.** Statische Typen, Browser-Zugriff und automatische Tests; ohne Rückmeldung fliegt der Agent blind. Status: belegt.
   Quelle: https://raw.githubusercontent.com/mattpocock/skills/HEAD/README.md
4. **TDD in vertikalen Scheiben.** Skill `tdd`: Red-Green-Refactor, eine vertikale Scheibe nach der anderen. Der Skill `diagnosing-bugs` baut zuerst eine Schleife, die für den Bug rot wird, dann minimieren, Hypothese, instrumentieren, fixen, Regressionstest. Status: belegt.
   Quelle: https://github.com/mattpocock/skills
5. **Plan zu Spec zu Tickets mit "Tracer Bullets".** `to-spec` veröffentlicht die Spec im Issue-Tracker, `to-tickets` zerlegt sie in dünne, einzeln prüfbare Tickets mit Blockierungs-Beziehungen; `implement` baut mit TDD und schließt mit `/code-review`. Status: belegt. Dass Tickets in ein frisches Kontextfenster passen sollen, steht nur bei MindStudio (sekundär).
   Quelle: https://github.com/mattpocock/skills, https://www.mindstudio.ai/blog/matt-pocock-claude-skills-system/
6. **Skills klein, editierbar, kombinierbar.** Bewusst kein großes Framework; GSD, BMAD und Spec-Kit würden Kontrolle wegnehmen und Fehlersuche erschweren. Status: belegt.
   Quelle: https://raw.githubusercontent.com/mattpocock/skills/HEAD/README.md
7. **Tiefe Module und regelmäßige Architekturpflege.** `codebase-design` (viel Verhalten hinter kleiner Schnittstelle) und `improve-codebase-architecture` gegen "Ball of Mud". Status: belegt.
   Quelle: https://github.com/mattpocock/skills
8. **`retro` nach der Session.** Schlägt Verbesserungen an der Agent-Umgebung vor. Sekundär laut MindStudio: Wiederkehrende mechanische Fehler gehören in Linter oder CI, nur echte Ermessensfragen in ein Standards-Dokument. Status: Skill belegt, Linter-Regel sekundär (und dort Kommentar des Autors).
   Quelle: https://github.com/mattpocock/skills, https://www.mindstudio.ai/blog/matt-pocock-claude-skills-system/
9. **Smart Zone: Kontext klein halten, lieber leeren als komprimieren.** Der Agent wird bei vollem Kontext schlechter (genannt werden etwa 100k bis 150k Tokens; er soll ab etwa 120k Verschlechterung bemerkt haben). Review in frischem Kontext. Die Zahlen und die Präferenz "clear statt compact" stammen aus Sekundärquellen. Status: nicht verifiziert (Schwellwerte), Grundidee sekundär.
   Quelle: https://www.aihero.dev/ai-coding-dictionary/smart-zone (Seite beim Abruf 404, nur über Suchergebnis bekannt), https://codewithandrea.com/articles/keep-coding-agent-smart-zone/
10. **`writing-for-agents` und `handoff`.** Anleitung für CLAUDE.md/AGENTS.md und Agent-Dokus; `handoff` verdichtet eine Session zu einem Dokument, mit dem ein frischer Agent weitermacht. Status: belegt (nur Beschreibung, Inhalt der Skills nicht gelesen).
    Quelle: https://github.com/mattpocock/skills

Nicht verifiziert: konkrete CLAUDE.md-Inhalte von Pocock. Sein Workshop "Day 2: Steering" soll CLAUDE.md, Progressive Disclosure und Regeln wie "Objekt-Parameter statt positionaler Parameter" behandeln; die Seite war beim Abruf 404, die Aussage stammt nur aus einem Suchergebnis (https://www.aihero.dev/workshops/day-2-steering-7ucsx).

## Was wir für QuizzMe übernehmen

Annahme: Vite + React + TypeScript; Skriptnamen wie `typecheck`, `test`, `lint` müssen im Projekt noch geprüft oder angelegt werden.

1. **Schlanke CLAUDE.md.** Nur Befehle (dev, `typecheck`, `test`, `lint`), Ordnerstruktur und wenige harte Regeln; Details in verlinkten Dateien unter `docs/`. Der Root-Inhalt wird jede Runde gelesen und kostet Kontext (Pocock, sekundär).
2. **Feedback-Schleife in CLAUDE.md festschreiben.** "Eine Aufgabe ist erst fertig, wenn Typecheck, Lint und Tests grün sind." Zusätzlich ein Stop-Hook oder PostToolUse-Hook in `.claude/settings.json`, der `tsc --noEmit` (und betroffene Tests) ausführt. Mechanische Regeln gehören in Linter/Hooks, nicht in Prosa (Pocock via MindStudio).
3. **Ticket-Workflow mit dünnen Scheiben.** Idee, Spec, Tickets (z. B. `docs/tickets/NNN-titel.md` oder GitHub Issues), jedes Ticket einzeln verifizierbar und in einer Session machbar, mit Abhängigkeiten. Eine Session pro Ticket.
4. **Vor größeren Features "grillen".** Ein eigener Skill oder Slash-Command `/grill` unter `.claude/`, der Fragen stellt, bis Entscheidungen klar sind, und das Ergebnis in die Spec schreibt. Der Skill `grilling` ist in dieser Umgebung bereits vorhanden.
5. **Test-first für Logik.** Quiz-Logik (Punktezählung, Fragenauswahl, Mischen) per TDD mit Vitest, eine Scheibe nach der anderen. Bei Bugs zuerst ein roter Regressionstest, dann der Fix.
6. **`GLOSSARY.md` für Fachbegriffe.** Einheitliche Wörter für Quiz, Frage, Antwort, Runde, Kategorie usw.; ADRs nur für echte Architekturentscheidungen. Der Skill `domain-modeling` ist bereits verfügbar.
7. **Kleine Diffs und Review-Pflicht.** CLAUDE.md-Regel: kleine, prüfbare Änderungen, nichts mergen, was man nicht erklären kann; vor dem Commit Diff lesen (Karpathy: Leash, Verstehen nicht auslagern).
8. **Kontext-Hygiene und Retro.** Pro Ticket frische Session (`/clear`) und bei Bedarf Handoff-Notiz in HANDOVER.md (existiert schon, Pfad im Projekt prüfen); am Ende kurze Retro, ob eine wiederkehrende Korrektur in Hook, Lint-Regel oder CLAUDE.md gehört.
