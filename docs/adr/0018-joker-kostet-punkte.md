# ADR-0018: Der Joker kostet Punkte, gesparte Joker bringen welche

- **Status:** angenommen
- **Datum:** 2026-12-22
- **Entschieden von:** Nutzer (Kosten und Belohnung), KI (Höhe und Umsetzung)

## Kontext

Der Joker war kostenlos, jeder Spieler hat zwei pro Duell. Dann nutzt ihn jeder immer. Der Nutzer will, dass er etwas kostet und dass belohnt wird, wer ohne auskommt. Die Höhe hat er offengelassen.

## Entscheidung

- Eine richtige Antwort mit Joker bringt **200 Punkte weniger** (`HINT_COST`). Falsch bleibt 0, es gibt nie Minuspunkte.
- Jeder nicht genutzte Joker bringt am Ende **100 Punkte** (`UNUSED_HINT_BONUS`), aber nur, wenn das Duell zu Ende gespielt wurde. Der Bonus zählt für Sieg und Niederlage.
- Dieselben Regeln gelten online, gegen den Bot und für den Bot selbst. Beide Werte stehen in `packages/quiz-core`.
- Der Preis steht am Knopf, der Abzug nach der Frage in der Punkte-Zeile, der Bonus auf der Ergebnisseite.
- Der Server liefert den Bonus als `hintBonus` getrennt von `score`. Sonst würde der Punktestand während der letzten Auflösung ohne Erklärung springen.

Warum diese Höhe: Eine richtige Antwort bringt 500 bis 1000 Punkte. Wer die Antwort kennt, verliert mit dem Joker 300 Punkte (200 Abzug, 100 Bonus). Wer ganz ratlos ist, verdoppelt bei 50:50 seine Chance und verliert im Schnitt nur etwa 10 bis 40 Punkte (gerechnet mit 750 Punkten für eine richtige Antwort). Bei Auswahlfragen ist Sparen also meist etwas besser, wie vom Nutzer gewünscht. Beim Tippen lohnt sich der Joker, wenn einem der Name mit dem Anfangsbuchstaben einfällt.

## Alternativen

- **Halbe Punkte:** hatte der Nutzer schon abgelehnt.
- **Nur Kosten, keine Belohnung:** erfüllt den Wunsch nicht.
- **Punkte sofort beim Klick abziehen:** ergäbe Minuspunkte, wenn die Antwort falsch ist.

## Folgen

- Der Bot streicht mit seinem Joker nichts, bezahlt ihn aber. Er wird dadurch etwas schwächer, am meisten auf „Leicht“, wo er ihn oft spielt.
- Auch wer gar nicht antwortet, bekommt den Bonus für seine zwei Joker.
