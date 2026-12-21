# ADR-0016: Verwechselbare Ablenker und Antwortarten 4/6/Tippen

- **Status:** angenommen
- **Datum:** 2026-12-21
- **Entschieden von:** Nutzer (Antwortarten, verwechselbare Ablenker), KI (Umsetzung und Datenquellen)

## Kontext

Bei Auswahlfragen waren die falschen Antworten (Ablenker) zufällige Länder. Die richtige Antwort war dadurch oft leicht zu erraten. Der Nutzer will Ablenker, die man wirklich verwechseln kann: zur Flagge von Norwegen also Schweden, Finnland, Dänemark und Island. Außerdem gilt neu: leicht = 4 Antworten, mittel = 6 Antworten, schwer = nur Tippen.

## Entscheidung

`buildQuestions` in `@quizzme/quiz-core` bekommt zwei freiwillige Quellen: `similar(itemId)` (ähnliche Items, beste zuerst) und `group(item)` (grobe Gruppe, z. B. Kontinent). `pickDistractors` wählt die Ablenker in dieser Reihenfolge:

1. zufällig aus den besten ähnlichen Items (die benötigte Anzahl plus 1, damit nicht jedes Duell gleich aussieht),
2. zufällig aus derselben Gruppe,
3. zufällig aus allen Items.

Kein Ablenker doppelt, nie die Lösung, gleicher Seed → gleiche Optionen. `DEFAULT_ANSWER_MODES` ist jetzt leicht 4, mittel 6, schwer Tippen.

- **Flaggen:** `src/data/similar-flags.json` wird von `scripts/flag-similarity.mjs` erzeugt. Zuerst kommen handgepflegte Gruppen ähnlicher Flaggen (`flag-lookalike-groups.json`, z. B. nordische Kreuze, Tschad/Rumänien/Andorra/Moldau, Indonesien/Monaco/Polen, panarabische und panafrikanische Farben). Danach füllt ein Farbtest bis 8 Einträge auf: Das Skript liest die SVGs von `flag-icons`, ordnet jede Fläche einer Farbgruppe zu, gewichtet nach Fläche und vergleicht zwei Flaggen über die Schnittmenge der Farbanteile. Bei Gleichstand gewinnt derselbe Kontinent. Quellen für die Gruppen: eigenes Wissen über Flaggen, Wikipedia „Flag families“ und „List of national flags by design“, Seterra „World: Similar Flags“.
- **Karte:** `src/data/map-neighbors.json` wird von `scripts/map-neighbors.mjs` erzeugt: Länder mit gemeinsamer Grenze (`topojson-client` `neighbors` auf `countries-50m`, nächster Mittelpunkt zuerst), danach die nächsten Länder nach Mittelpunkt-Abstand (`d3-geo`) bis 8 Einträge. Inselstaaten bekommen so ihre nächsten Nachbarn.
- Beide Quizze geben den Kontinent als Gruppe mit.

## Alternativen

- **Weiter zufällig:** zu leicht, vom Nutzer abgelehnt.
- **Nur Farbtest für Flaggen:** findet viele rot-weiß-blaue Flaggen, die sich im Aufbau kaum ähneln. Deshalb nur als Ergänzung nach den Gruppen.
- **Nur Kontinent:** zu grob, z. B. Norwegen gegen Portugal.
- **Ähnlichkeit zur Laufzeit berechnen:** langsamer und schwer zu prüfen. Fest erzeugtes JSON ist im Review sichtbar.

## Folgen

- Auswahlfragen werden deutlich schwerer, vor allem mittel mit 6 Antworten.
- Neue Gruppen werden in `flag-lookalike-groups.json` gepflegt, danach `node scripts/flag-similarity.mjs` laufen lassen. Die Nachbarn neu erzeugen mit `npm run generate:neighbors -w @quizzme/quiz-map`.
- Andere Quizze können eigene `similar`- und `group`-Funktionen mitgeben; ohne sie bleibt es beim Zufall.
