# ADR-0003: Convex als Backend

- **Status:** angenommen
- **Datum:** 2026-12-21
- **Entschieden von:** Nutzer

## Kontext
Das Duell braucht Serverzeit, Live-Updates und einen Timer, der Runden pünktlich schließt. Dazu kommen Gast-Accounts, die später zu Konten werden, sowie Rangliste und Lernstand.

## Entscheidung
Convex für Datenbank, Server-Funktionen, Live-Abfragen, Scheduler und Auth (Convex Auth, anonymer Gast).

## Alternativen
Supabase: bekannt, SQL, aber Duell-Timing müsste selbst gebaut werden. Firebase: starke Bindung an Google, NoSQL passt schlecht zu Ranglisten. Siehe `research/backend-choice.md`.

## Folgen
Kein SQL, Ranglisten brauchen geplante Indizes. Autorisierung steht in jeder Funktion. Accounts und Keys legt nur der Nutzer an.
