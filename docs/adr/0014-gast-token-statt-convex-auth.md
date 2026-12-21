# ADR-0014: Gast-Token statt Convex Auth

- **Status:** angenommen
- **Datum:** 2026-12-21
- **Entschieden von:** KI (Hauptsitzung hat den Plan geprüft)

## Kontext
`docs/HANDOVER.md` sieht für Gäste „Convex Auth mit anonymem Gast“ vor. Die aktuelle Version `@convex-dev/auth` 2.1 hat aber keinen anonymen Anbieter mehr, und Version 1 ist abgekündigt (geprüft mit `npm view @convex-dev/auth dist-tags`). Die mitgelieferte Convex-Doku (`node_modules/convex/docs/what-to-use-when.md`) empfiehlt für anonyme Sitzungen eine vom Client erzeugte Sitzungs-ID. Das Duell braucht trotzdem eine sichere Antwort auf die Frage „wer ruft auf?“, sonst könnte jemand für den Gegner antworten.

## Entscheidung
Gäste haben einen eigenen, geheimen **Gast-Token** statt eines Convex-Auth-Kontos.

- Der Browser erzeugt einmalig 32 Zufallsbytes als base64url (43 Zeichen) und speichert sie lokal.
- Der Server speichert nur den SHA-256-Hash (`players.tokenHash`), nie den Token selbst.
- Jede öffentliche Duell-Funktion bekommt den Token als Argument und ruft zuerst `requirePlayer` (`convex/guest.ts`) auf. Danach prüft sie selbst, ob der Spieler zum Duell gehört.
- Der Token wird nie zurückgegeben, nie geloggt und steht nie in einer URL. Der Einladungslink enthält nur den Einladungscode.
- Kein neues Paket: kein `convex-helpers`, kein `@convex-dev/auth`.

## Alternativen
- `@convex-dev/auth` 1.x mit anonymem Anbieter: abgekündigt.
- `@convex-dev/auth` 2.x mit Konto-Pflicht: widerspricht „Gäste spielen sofort“.
- `convex-helpers` Sessions: macht im Kern dasselbe, bringt aber ein weiteres Paket mit. Die Sitzungs-ID stünde dort als Klartext in der Datenbank.

## Folgen
- Wer den Token kennt, ist dieser Gast. Er bleibt deshalb im Browser und geht nur an Convex-Funktionen.
- Ein verlorener Token (z. B. Browserdaten gelöscht) heißt: neuer Gast. Für Duelle ist das vertretbar.
- Später (Konten, Ticket nach T8): Convex Auth v2 für Konten. Beim Anlegen eines Kontos wird der bestehende Gast-Spieler mit dem Konto verknüpft, damit der Fortschritt bleibt.
- `docs/ARCHITECTURE.md` nennt noch `auth.ts` und „Convex Auth (Gast zuerst)“. Diese Stellen sind veraltet und werden von der Hauptsitzung angepasst.
