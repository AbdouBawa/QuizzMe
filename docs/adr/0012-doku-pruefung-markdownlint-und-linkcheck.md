# ADR-0012: Doku-Prüfung mit markdownlint-cli2 und eigenem Linkcheck

- **Status:** angenommen
- **Datum:** 2026-12-21
- **Entschieden von:** KI (Ticket T3, Vorgabe aus `docs/README.md` Regel 5)

## Kontext
Die Doku soll in `npm run lint` geprüft werden: Markdown-Stil und kaputte Links, ohne Netzwerk.

## Entscheidung
- `markdownlint-cli2` 0.25.0 (fest gepinnt) mit `.markdownlint-cli2.jsonc`. Abgeschaltet sind nur Regeln, die für deutsche Prosa und breite Tabellen nicht passen (Zeilenlänge, Leerzeilen um Überschriften und Listen, lose URLs, doppelte Überschriften, Inline-HTML, Fett als Überschrift, Tabellenstil). Alles andere bleibt an.
- Linkcheck als eigenes kleines Skript `scripts/check-doc-links.mjs` (keine neue Abhängigkeit, mit Tests). Es prüft nur, ob relative Links auf vorhandene Dateien oder Ordner zeigen. Keine `#Anker`, keine Web-Links.
- `npm run lint:docs` ist Teil von `npm run lint`. `docs/prototype/` und die von Convex erzeugte `AGENTS.md` sind ausgenommen.

## Alternativen
- `remark-validate-links` (prüft auch Anker): zieht das ganze remark-Ökosystem nach sich. Gekürzt, siehe PROGRESS „Gekürzt“.
- Web-Links prüfen: braucht Netzwerk und ist unzuverlässig, bewusst nicht.

## Folgen
Anker (`#abschnitt`) werden nicht geprüft. Kommt ein neues Markdown-Muster vor, das die Regeln nicht kennen, wird die Konfiguration angepasst, die Regel aber nur mit Begründung im ADR abgeschaltet.
