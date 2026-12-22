# ADR-0020: Revanche als neues, verknüpftes Duell

- **Status:** angenommen, ergänzt durch [ADR-0021](0021-revanche-mit-anderem-spiel.md) (Quiz und Stufe wählbar)
- **Datum:** 2026-12-22
- **Entschieden von:** Nutzer (Revanche ohne neuen Link), KI (Ablauf)

## Kontext

Nach einem Online-Duell musste man für die nächste Runde einen neuen Link verschicken. Der Nutzer will gegen denselben Freund einfach weiterspielen.

## Entscheidung

- **Beide müssen wollen.** Der Erste drückt „Revanche“ und wartet. Der andere sieht sofort „… will eine Revanche!“ und nimmt mit einem Klick an. Drücken beide gleichzeitig, gilt das als Zusage.
- **Neues Duell statt Zurücksetzen.** `rematch.ask` legt bei der Zusage ein neues Duell mit neuem Code und neuen Fragen an: gleiche Spieler, gleiches Quiz, gleiche Stufe. Das alte zeigt mit `rematchId` darauf. Beide Browser wechseln von selbst dorthin.
- **Wer gefragt hat, startet.** Er ist Gastgeber des neuen Duells. Seine Ergebnisseite startet es, sobald sie die Zusage sieht und der Tab sichtbar ist. So läuft die Uhr nicht los, wenn er schon weg ist. Der andere wartet dann in der Lobby.
- **Nur kurz nach der Zusage von selbst.** `rematch.begin` startet nur in der ersten Minute (Serverzeit). Kommt der Gastgeber später zurück, landet er in der Lobby und startet selbst, denn der andere kann inzwischen weg sein.
- **Alte Ergebnisse springen nicht.** Wer ein altes Duell später neu öffnet, sieht nur den Knopf „Zur Revanche“.

## Alternativen

- **Dasselbe Duell zurücksetzen:** Alte Antworten, Punkte und geplante Runden müssten weg, das alte Ergebnis wäre verloren. Der Lernmodus erkennt Duelle am Code und würde jede Revanche ignorieren.
- **Server startet sofort bei der Zusage:** Wer gefragt hat und inzwischen gegangen ist, verliert dann ein Duell, das er nie gesehen hat.

## Folgen

- Eine Revanche geht auch nach dem Aufgeben und beliebig oft hintereinander.
- Es gibt keine Anzeige, ob der andere noch da ist. Eine Anfrage bleibt stehen, bis er antwortet.
