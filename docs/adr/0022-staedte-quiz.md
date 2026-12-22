# ADR-0022: Städte-Quiz mit einem Punkt auf der Karte

- **Status:** angenommen
- **Datum:** 2026-12-22
- **Entschieden von:** Nutzer (Idee und Prototyp), KI (Umsetzung)

## Kontext

Viertes Quiz: Eine Stadt ist auf der Weltkarte markiert, der Spieler nennt sie. Es soll überall laufen, wo die anderen drei laufen. Online darf die Lösung erst nach der Runde beim Browser ankommen. Karte und Städte brauchen dieselbe Weltkarte, ein Quiz-Paket darf aber kein anderes importieren.

## Entscheidung

- **Draht-Prompt:** Der Client bekommt `{ kind: "city-point", lon, lat }` mit zwei Nachkommastellen, nie die ID oder den Namen der Stadt. Die Antwortmöglichkeiten sind wie bei den anderen Quizzen IDs.
- **Weltkarte:** Laden, Projektion, Zoom-Rechnung und Farben liegen in `@quizzme/ui/world-map`. Beide Kartenquizze benutzen sie. Der eigene Unterpfad hält `d3-geo` und `world-atlas` aus Seiten ohne Karte heraus.
- **Falsche Antworten:** aus den nächsten Städten, mindestens 150 km entfernt, damit man sie am Punkt unterscheiden kann. Ausnahme im Lernmodus: Eine frühere eigene Verwechslung steht wieder zur Auswahl, auch wenn sie näher liegt. `quiz-core` bleibt unverändert.
- **Stufen:** nach Bekanntheit (`fame`), 40 leicht, 40 mittel, 40 schwer.
- **Ansicht:** wie im Prototyp mit Zoom, Ziehen und kleiner Weltkarte, ohne Kameraflug.

## Alternativen

- **Karte als Bild vom Server:** mehr Aufwand, und Zoomen ginge nicht.
- **Höchstens 2 falsche Antworten pro Land:** bräuchte neue Logik in `quiz-core`.
- **Weltkarte im Karten-Paket lassen:** dann müsste `quiz-cities` ein anderes Quiz importieren.

## Folgen

- **Restrisiko, bewusst akzeptiert (wie ADR-0019):** Wer die Daten im Browser mitliest, kann die Stadt aus den Koordinaten nachschlagen. Auf dem Bildschirm steht der Name erst nach dem Auflösen.
- Die Städteliste liegt in `packages/quizzes/cities/src/data/cities.json`. Städte-IDs stehen im Lernstand und in gespeicherten Duellen, also nicht umbenennen.
