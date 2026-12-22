# ADR-0023: Lobby für bis zu 8 Spieler neben dem Duell

- **Status:** angenommen
- **Datum:** 2026-12-22
- **Entschieden von:** Nutzer (Lobby, Host startet, Ranking), KI (Umsetzung und Zahlen)

## Kontext

Bisher spielen online genau zwei gegeneinander, und der Code geht überall von zwei Spielern aus. Jetzt sollen mehrere Freunde zusammen spielen. Der Host startet, am Ende steht eine Rangliste. Bauplan und Rechnung zu den Grenzen von Convex: `docs/research/lobby-plan.md`.

## Entscheidung

- **Eigene Tabellen und Funktionen** in `convex/party/`. Das Duell bleibt, wie es ist. Fragen bauen, Antworten prüfen, Punkte und Zeitplan kommen weiter aus denselben Bausteinen. In der Web-App teilen sich Duell und Lobby den Spielbildschirm (`QuestionFrame`).
- **2 bis 8 Spieler.** Der Host zählt mit.
- **Zwei Live-Abfragen:** `party.view.board` ist für alle gleich und wird darum nur einmal berechnet. `party.view.me` ist klein und persönlich. `board` braucht einen geheimen Schlüssel aus `me`; wird jemand entfernt, gilt ein neuer.
- **Nichts vor Rundenende:** Punkte werden erst beim Schließen der Runde gespeichert. Vorher sieht man nur, wie viele geantwortet haben, und die eigene Auswahl ohne Bewertung.
- **Niemand wartet ewig.** Wer zwei Fragen in Folge verpasst, gilt als abwesend. Die Runde endet dann ohne ihn. Eine Antwort oder die nächste Berührung (`wake`) macht ihn wieder aktiv. Wer am Ende abwesend ist, bekommt keinen Bonus für gesparte Joker.
- **Später dazukommen** geht: ab der nächsten Frage, mit 0 Punkten und ohne Bonus für gesparte Joker.
- **Host weg:** Verlässt er die Lobby, wird der Nächste Host. „Nochmal“ darf zuerst nur der Host, 30 Sekunden nach dem Spiel jeder; wer es drückt, ist dann Host.
- **„Nochmal“ führt in den Warteraum**, mit gleichem Code. Wer abwesend war, bleibt es bis zur nächsten Berührung. Dort kann der Host Quiz und Stufe ändern.
- **Gleiche Punkte, gleicher Platz** (1, 1, 3). Gleiche Namen bekommen eine Nummer („Ali (2)“).

## Alternativen

- **Duell-Tabellen auf mehrere Spieler umbauen:** ein Code für alles, aber großes Risiko für laufende Duelle und Daten in Produktion.
- **Eine Live-Abfrage pro Spieler mit allem:** einfacher, kostet bei 8 Spielern aber ein Vielfaches an Datenbank-Verkehr.
- **Mehr als 8 Spieler:** Die Aufrufe wachsen etwa im Quadrat, das kostenlose Kontingent wäre schnell leer.

## Folgen

- Schließt der Host im Warteraum nur den Tab, bleibt er Host und die anderen können nicht starten. Sie müssen eine neue Lobby öffnen. Während des Spiels und danach ist das gelöst.
- Alte Lobbys bleiben in der Datenbank, wie alte Duelle auch.
- Der Verbrauch ist gerechnet, nicht gemessen. Nach den ersten Spielen im Convex-Dashboard nachsehen.
