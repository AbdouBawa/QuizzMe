# ADR-0017: Lernmodus mit Leitner-Boxen, Lernstand im Browser

- **Status:** angenommen
- **Datum:** 2026-12-22
- **Entschieden von:** Nutzer (Lernmodus für wiederkehrende Fehler, Ablauf von anderen Apps abschauen), KI (Regeln und Umsetzung)

## Kontext

Der Nutzer will, dass die App erkennt, wo ein Spieler immer wieder Fehler macht, und dass er genau das üben kann. Konten gibt es noch nicht, Gäste spielen sofort.

Vorbilder: Duolingo sammelt Fehler in einem eigenen Übungsbereich und lässt je Runde 10 davon üben (<https://blog.duolingo.com/guide-to-duolingo-practice-hub>). Beim Leitner-System wandert eine Karte bei einem Fehler zurück in Box 1 und kommt sonst in immer größeren Abständen wieder (<https://en.wikipedia.org/wiki/Leitner_system>). Anki zeigt eine vergessene Karte zuerst noch einmal und standardmäßig nach einem Tag wieder (<https://docs.ankiweb.net/deck-options.html>).

## Entscheidung

- **Lernstand pro Item** (`ReviewItem`): Box 1 bis 5. Falsch → Box 1, sofort fällig. Richtig, wenn fällig → eine Box weiter, wieder fällig nach 1, 3 und 7 Tagen, danach gelernt. Vier Stunden Toleranz, damit „morgen etwas früher“ zählt. Richtig vor dem Termin oder mit Joker ändert nichts. Nie falsch und richtig beantwortet = gelernt.
- **Muster:** Zu jedem Fehler wird die falsche Antwort gemerkt. Daraus entstehen Verwechslungspaare und der Kontinent mit den meisten offenen Fehlern (ab 3).
- **Übungsrunde:** bis zu 10 Fragen ohne Uhr, dringendste zuerst ausgewählt, dann gemischt. Freie Plätze gehen an das verwechselte Gegenstück, sonst wäre die Lösung bei „Norwegen oder Island?“ immer dieselbe. Die Verwechslung steht immer mit zur Auswahl. Nach einem Fehler sieht man beide Bilder nebeneinander, die Frage kommt nach drei anderen noch einmal. Wurde schon alles einmal gefragt, bietet „Auffrischen“ 10 beliebige Fragen an.
- **Antwortart nach Box:** Box 1 = 4 Antworten, Box 2 = 6 Antworten, ab Box 3 tippen.
- **Speicher:** `localStorage`, Schlüssel `quizzme.learning.v1`. Die letzten 5000 Runden-Schlüssel werden gemerkt, damit Neuladen oder ein alter Link keine Runde doppelt zählt. Gibt jemand auf, zählt die gerade offene Frage nicht als Fehler. Ist der Speicher gesperrt, gilt der Stand bis zum Schließen der Seite.
- Das ungenutzte Interface `ProgressStore` ist entfernt. Es gibt nur eine Umsetzung.

## Alternativen

- **Eigene Tabelle in Convex:** ohne Konto kein Gewinn, der Gast-Token liegt ebenfalls nur im Browser.
- **Rechenverfahren wie in Anki (SM-2, FSRS):** genauer, braucht aber mehr Daten und ist für Spieler schwer zu durchschauen.
- **Nur eine Fehlerliste ohne Wiederholung:** Fehler wären nach einmal Üben weg, auch wenn sie nicht sitzen.

## Folgen

- Der Lernstand hängt am Browser. Mit den Konten muss er übertragen werden (`docs/HANDOVER.md`: Ein Gast behält seinen Fortschritt).
- Die Zahlen (1/3/7 Tage, 4 → 6 → Tippen) sind gewählt, nicht belegt. Sie stehen an einer Stelle: `packages/quiz-core/src/learn/review.ts`.
