# QuizzMe-Doku

Alle Dokumentation liegt hier in `docs/`. Sie ist das Gedächtnis des Projekts: Jede neue KI-Sitzung liest sie, statt sich auf alte Chats zu verlassen.

## Wo steht was?

| Datei / Ordner | Inhalt | Wird aktualisiert |
|---|---|---|
| `HANDOVER.md` | Verbindliche Entscheidungen und Regeln des Nutzers. **Zuerst lesen.** | wenn der Nutzer etwas entscheidet |
| `PROGRESS.md` | Aktueller Stand, nächster Schritt, offene Fragen | nach **jedem** Ticket |
| `TICKETS.md` | Alle Tickets mit Status und Definition of Done | wenn ein Ticket startet oder fertig wird |
| `ARCHITECTURE.md` | Wie die App aufgebaut ist (Überblick, Ordner, Datenfluss) | wenn sich die Struktur ändert |
| `adr/` | Architektur-Entscheidungen (ADR = Architecture Decision Record), eine Datei pro Entscheidung | bei jeder neuen technischen Entscheidung |
| `DEPLOY.md` | Anleitung für den Nutzer: Convex und Vercel einrichten | wenn sich der Build oder das Hosting ändert |
| `AI-SETUP.md` | Wie die KI technisch eingehegt wird: Hooks, Sperren, Helfer-Agents, Modelle | wenn sich Hooks oder Settings ändern |
| `GLOSSARY.md` | Feste Begriffe (Duell, Runde, Item …), damit Code und Doku dieselben Wörter benutzen | wenn ein neuer Fachbegriff entsteht |
| `research/` | Recherchen mit Quellen | bei neuer Recherche |
| `prototype/` | Quellen des klickbaren Prototyps (Design-Vorlage) | nur bei Design-Änderungen |
| `packages/*/README.md`, `apps/*/README.md` | Je ein kurzer Steckbrief pro Paket: wozu, was es exportiert, wovon es abhängt | mit dem Paket |

## Regeln

1. **Doku gehört zur Definition of Done.** Ein Ticket ist erst fertig, wenn `PROGRESS.md` und `TICKETS.md` aktuell sind und betroffene Doku (ARCHITECTURE, Paket-README, GLOSSARY) nachgezogen ist.
2. **Neue Entscheidung = neues ADR** nach `adr/0000-template.md`, fortlaufend nummeriert. Alte ADRs werden nicht gelöscht, sondern als „ersetzt durch ADR-XXXX“ markiert.
3. **Begriffe aus `GLOSSARY.md` benutzen**, auch im Code (Typnamen, Funktionsnamen).
4. **Einfaches Deutsch** in allen Dokumenten für den Nutzer. Code-Kommentare und Bezeichner im Code auf Englisch.
5. **Automatisch geprüft:** Markdown-Lint und ein Linkcheck laufen mit `npm run lint`. Ein Stop-Hook erinnert vor „fertig“ daran, `PROGRESS.md` zu aktualisieren (siehe `AI-SETUP.md`). Der Linkcheck prüft nur, ob Dateien existieren, keine `#Anker`.
