# Backend-Wahl: Ist Supabase wirklich die beste Idee?

> **Erledigt:** Der Nutzer hat am 2026-12-21 Convex gewählt, ohne Spike. Dieses Dokument ist nur noch Hintergrund.

Stand: 2026-12-21. Die Bewertung ist neutral und beruht auf Wissen, das nicht live geprüft wurde. **Preise und Limits vor der Entscheidung auf den Anbieterseiten aktuell prüfen.** Der Nutzer entscheidet vor T8 (Duell).

## Was QuizzMe vom Backend braucht

1. Gäste mit anonymem Account, der später zum echten Konto wird und den Fortschritt behält.
2. **Duell in Echtzeit**: Der Server ist maßgeblich. Er misst die Zeit, schließt Runden nach Ablauf der Deadline und verrät die Lösung erst danach.
3. Rangliste, Profile und Lernstand (verteilte Wiederholung).
4. Deploy per git push, gut zusammen mit Vercel und Next.js.

## Kandidaten

| | Supabase | Convex | Firebase |
|---|---|---|---|
| Datenbank | Postgres (SQL) | eigene reaktive Dokument-DB, Abfragen in TypeScript | Firestore (NoSQL-Dokumente) |
| Gast → Konto | ✅ anonyme Anmeldung, später verknüpfen | ✅ über Convex Auth (anonymer Provider) | ✅ sehr ausgereift |
| Echtzeit | Realtime Broadcast + Postgres Changes | **eingebaut**: jede Abfrage aktualisiert sich live | Listener auf Dokumente |
| Server-Logik fürs Duell | in Next Route Handlers, Kleber zu Realtime selbst bauen | **Mutations laufen transaktional auf dem Server**, `Date.now()` ist die Serverzeit | Cloud Functions oder Next Route Handlers |
| Runde nach Ablauf schließen | kein eingebauter Timer, Lösung „lazy“: der Server prüft bei der nächsten Anfrage | **Scheduler eingebaut** (`ctx.scheduler.runAfter`) schließt die Runde pünktlich | Cloud Tasks / Scheduler, umständlich |
| Rangliste, Auswertungen | **stark** (SQL, Views, Indizes) | geht, Indizes selbst planen, kein SQL | schwach (NoSQL, Zähler selbst pflegen) |
| Kennst du schon | **ja** (Lernplattform) | nein | nein |
| Bindung an Anbieter | gering (Standard-Postgres, Open Source) | mittel (eigenes Modell, Backend ist Open Source und selbst hostbar) | hoch |
| Bekannte Haken | Gratis-Projekte werden nach Inaktivität pausiert; RLS-Regeln sind fehleranfällig; jede Antwort ist ein Serverless-Aufruf plus Broadcast | neues Denkmodell, weniger verbreitet, kein SQL | Abrechnung pro Lese-Vorgang, NoSQL passt schlecht zu Ranglisten |

## Ehrliches Urteil

- **Firebase** fällt raus: Es bindet stark an den Anbieter, und NoSQL passt schlecht zu Ranglisten und Auswertungen.
- **Für den Kern der App, das Duell, passt Convex technisch am besten.**
  - Spielstand, Zeitmessung und das pünktliche Schließen von Runden sind dort eingebaut.
  - Bei Supabase müssen wir genau diesen Teil selbst zusammenbauen: Route Handler, Broadcast, Deadline-Prüfung. Das ist machbar, aber der fehleranfälligste Teil des Projekts.
- **Supabase gewinnt bei allem anderen.**
  - Du kennst es schon.
  - SQL macht Ranglisten und Statistiken einfach.
  - Der Anbieter bindet kaum, weil es Standard-Postgres ist.
- **Empfehlung:** Ein kleiner Probeaufbau (Spike) vor T8. Das Duell wird einmal mit Convex und einmal mit Supabase auf Basis derselben `DuelPort`-Schnittstelle gebaut, jeweils nur der Kern. Gewählt wird das, was weniger Kleber-Code braucht und sich in Tests stabiler verhält. **Läuft der Supabase-Spike sauber, nimm Supabase**, weil du es kennst und es dich weniger bindet. Gibt es Probleme mit Timing oder Konsistenz, nimm Convex.

Bis dahin bleibt alles hinter Interfaces mit lokalen Adaptern, deshalb blockiert diese Frage nichts.
