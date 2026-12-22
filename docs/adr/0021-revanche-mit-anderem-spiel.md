# ADR-0021: Revanche auch mit einem anderen Spiel

- **Status:** angenommen, ergänzt [ADR-0020](0020-revanche-als-neues-duell.md)
- **Datum:** 2026-12-22
- **Entschieden von:** Nutzer (Quiz und Stufe wählbar), KI (Ablauf)

## Kontext

Die Revanche ging nur mit demselben Quiz und derselben Stufe. Wer nach „Karte, Mittel“ lieber „Hauptstädte, Leicht“ spielen wollte, musste wieder einen Link schicken.

## Entscheidung

- **Schnell bleibt schnell.** „Revanche“ schlägt weiter mit einem Klick dasselbe Spiel vor. „Anderes Spiel wählen“ öffnet daneben die bekannte Auswahl von Quiz und Stufe.
- **Der andere sieht das Spiel.** Neben „… will eine Revanche!“ stehen Quiz und Stufe. Er nimmt an oder schlägt selbst etwas anderes vor.
- **Es gibt immer nur einen Vorschlag.** Ein neuer ersetzt den alten. `rematch.ask` schickt mit, was der Spieler will. Nur wenn das dem Vorschlag des anderen gleicht, gilt es als Zusage. So gilt eine Zusage immer für das Spiel, das der Knopf beim Drücken gezeigt hat.
- **Bis zur Zusage änderbar.** Der eigene Vorschlag gilt weiter, während man einen neuen auswählt. Nimmt der andere ihn in der Zeit an, geht es los.
- **Gastgeber** ist, von wem der angenommene Vorschlag kam. Alles Weitere bleibt wie in ADR-0020.

## Alternativen

- **Auswahl erst in der Lobby:** Der andere stimmt zu, ohne zu wissen, was gespielt wird, und es kommt ein Schritt dazu.
- **Der Gastgeber entscheidet allein:** Der andere kann nur ablehnen, nicht mitreden.

## Folgen

- „Neues Duell“ auf der Ergebnisseite heißt online jetzt „Anderer Gegner“, damit niemand dort die Auswahl für denselben Freund sucht.
- Ohne `settings` meint `rematch.ask` das alte Spiel. Das hält alte offene Tabs am Laufen.
