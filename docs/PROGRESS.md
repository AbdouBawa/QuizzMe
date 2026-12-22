# QuizzMe: Fortschritt

Stand: 2026-12-22. Kurz halten (etwa eine Bildschirmseite). Ältere Details: Git-Historie dieser Datei, Fallen beim Arbeiten in `docs/ARCHITECTURE.md`.

## Stand

- Fertig: T1–T5, T7 Teil A (Duell-Backend), T8 (Karte), T8b (Hauptstädte), T6b (verwechselbare Antworten). Sperren gehärtet (Commit 68bf493).
- Gegen den Bot spielbar: `/de/play`. Flaggen, Karte und Hauptstädte, Leicht/Mittel/Schwer, mit zwei Jokern pro Duell, die Punkte kosten (T6c).
- T7 Online-Duell mit Einladungslink, mit allen drei Quizzen (ADR-0019): `/de/invite`, der Freund öffnet `/d/<Code>`. Mit zwei getrennten Browsern komplett durchgespielt.
- Revanche ohne neuen Link (ADR-0020, ADR-0021): Auf der Ergebnisseite dasselbe Spiel noch einmal oder ein anderes Quiz und eine andere Stufe vorschlagen. Der andere nimmt an oder schlägt etwas anderes vor.
- Spielbildschirm nach Rückmeldung umgebaut: alles passt ohne Scrollen auf den Bildschirm, Karte mit klar markiertem Land.
- Sprachen: Deutsch, Englisch und Arabisch (T9, `/ar`, von rechts nach links). Umschalten über den Sprach-Knopf oben auf der Startseite.
- Lernmodus (T10, `/de/learn`): merkt sich Fehler aus Duellen, zeigt Verwechslungen und den schwächsten Kontinent, übt sie in kurzen Runden.
- GitHub-Prüfung: `.github/workflows/ci.yml` (npm ci, lint, typecheck, test, build, format:check, Node aus `.nvmrc`).
- T11 Städte-Quiz (ADR-0022): viertes Quiz überall (Bot, online, Revanche, Lernen, de/en/ar). Karte mit Punkt, Zoom und Ziehen.

- T12 Lobby für 2 bis 8 Spieler (ADR-0023): `/de/party` erstellt sie, Freunde kommen über `/p/<Code>` oder tippen den Code auf der Startseite ein. Rangliste nach jeder Frage und am Ende, „Nochmal“ mit gleichem Code. Mit drei getrennten Browsern durchgespielt.

## In Arbeit

- Nichts.

Seit dem 2026-12-22 online: <https://quizz-me.vercel.app> (Vercel Hobby, Convex Free in Irland, Konten vom Nutzer). Jeder Push auf `main` geht dort live.

Der Nutzer hat am 2026-12-22 ausnahmsweise alle Entscheidungen an die KI gegeben (Zeitrahmen etwa 1 Stunde) und korrigiert im Nachhinein. Accounts, Keys und Deploy bleiben bei ihm.

## Entscheidungen der KI zum Nachprüfen

- Test-Werkzeuge jsdom und @testing-library/react für Klick-Tests in `apps/web` (vom Nutzer erlaubt).
- Verlassen der Spielseite beendet das Spiel gegen den Bot, nur Neuladen dieser Seite stellt es wieder her.
- Joker: Gestrichene Antworten bleiben blass stehen, damit nichts springt. Der Bot kann trotz Joker eine gestrichene Antwort wählen.
- Joker-Preis (ADR-0018): 200 Punkte weniger bei richtiger Antwort, 100 Punkte für jeden gesparten Joker am Ende. Der Nutzer wollte Kosten und Belohnung, die Zahlen hat die KI gewählt. Ändern: `HINT_COST` und `UNUSED_HINT_BONUS` in `packages/quiz-core`.
- Bot-Tempo (Nutzer am 2026-12-22: „brauchen viel zu lange“): Leicht etwa 4–7 s, Mittel 3–6 s, Schwer 2–5 s. Die Zahlen hat die KI gewählt (`BOT_PROFILES` in `local/bot.ts`). Schneller heißt auch mehr Zeitbonus für den Bot.
- Aufgeben im Online-Duell heißt verloren, auch mit mehr Punkten.
- Karte: Bei einsamen Inseln zoomt sie heraus, bis zwei größere Länder zu sehen sind.
- Online behält der Anfangsbuchstabe die Sprache vom ersten Klick, sonst gäbe es zwei Joker.
- GitHub-Prüfung bekommt 4 GB Speicher (`NODE_OPTIONS` in `ci.yml`), weil ESLint mit 2 GB abstürzte. Regeln unverändert.
- In `docs/HANDOVER.md` steht neu die Joker-Vorgabe des Nutzers (zwei pro Duell).
- Startseite nach dem Prototyp (Nutzerwunsch vom 2026-12-22): „Freund einladen“, „Gegen Bot spielen“, drei Quiz-Kacheln. Eine Kachel öffnet die Einrichtung mit gewähltem Quiz (`/play?quiz=map`). Anmelden, Rangliste und Profil aus dem Prototyp fehlen auf der Seite, weil es sie noch nicht gibt. „Freund einladen“ öffnet die Auswahl von Quiz und Schwierigkeit.
- Arabisch: Texte, Länder- und Städtenamen hat die KI geschrieben, ein Muttersprachler sollte sie durchsehen. Zusätzliche Schrift Cairo, neue Pakete `@mui/stylis-plugin-rtl` und `stylis`. Der Joker-Buchstabe lässt „ال“ weg, sonst wäre er oft wertlos.
- Lernmodus (ADR-0017): Abstände 1/3/7 Tage und die Steigerung 4 Antworten → 6 Antworten → Tippen hat die KI gewählt. Eine richtige Antwort mit Joker zählt nicht als gelernt. Wer mehr als zwei Fragen in Folge nicht antwortet, gilt als weg, diese Fragen zählen nicht als Fehler. Dasselbe gilt für eine Frage, die beim Aufgeben noch offen war.
- Karte und Hauptstädte online (ADR-0019): Wer die Daten im Browser mitliest, kann dort schummeln, bei Hauptstädten am leichtesten. Auf dem Bildschirm wird die Lösung vorher nicht verraten.
- Lobby (ADR-0023): höchstens 8 Spieler, abwesend nach 2 verpassten Fragen, „Nochmal“ nach 30 Sekunden auch ohne Host. Wer am Ende abwesend ist, bekommt keinen Bonus für gesparte Joker (im Duell schon).
- Expressive-Formen (cookie, clover, sunny) kommen aus `ExpressiveShape` in `packages/ui`.
- Deploy-Anleitung `docs/DEPLOY.md` und Build-Skript `scripts/vercel-build.mjs`. Ohne `CONVEX_DEPLOY_KEY` baut Vercel nur die Web-App. Mit den echten Konten ausprobiert: Online-Duell mit zwei Browsern bis zum Ende gespielt.

## Als Nächstes

Tickets in der Reihenfolge von `docs/TICKETS.md`. Beim Online-Duell fehlen noch: Teilen-Menü am Handy, Name des Gastgebers und Bild in der Link-Vorschau.

- Lobby, bekannte Lücke: Schließt der Host im Warteraum den Tab, kann niemand starten, die anderen brauchen eine neue Lobby. Wer im letzten Spiel den Tab geschlossen hat, steht nach „Nochmal“ wieder in der Liste und belegt einen Platz, bis der Host ihn entfernt. Es wartet aber niemand auf ihn, und er wird nicht Host. Arabische Texte der Lobby sollte ein Muttersprachler ansehen. Verbrauch nach den ersten Spielen im Convex-Dashboard messen.
- Städte-Quiz: Stufen nach Bekanntheit (40/40/40), falsche Antworten mindestens 150 km entfernt, Hongkong zählt als China, kein Kameraflug. Auf sehr kleinen Karten (Vergleich im Lernmodus) gibt es weder Zoom noch Ziehen, damit die Seite dort normal scrollt.

## Offene Fragen an den Nutzer

- `.claude/worktrees/**` in `.oxlintrc.json` ignorieren? Sonst prüft `eslint .` die Helfer-Kopien mit und stürzt bei mehreren ab.
- Node: Auf dem Mac läuft Node 26, `.nvmrc` sagt 22. Lokal auf 22 wechseln (nvm/fnm) oder `.nvmrc` anheben?
- „Schnelles Spiel“ gegen fremde Gegner? Bisher nur Einladungslink.
- Kein Convex Auth, sondern eigenes Gast-Token (ADR-0014). In Ordnung?
- Flaggen-IDs im Duell sind fest (ADR-0015), mit viel Aufwand erratbar. Für Spiele unter Freunden in Ordnung?
- Lokales Convex-Programm (170 MB) liegt in `.local/convex-home/`. Lieber in `~/.cache/convex`?
- `npm run build` lädt die Schrift einmal aus dem Internet. Jeder `next`-Befehl legt den leeren Ordner `~/Library/Preferences/nextjs-nodejs` an. Beides in Ordnung?

## Gekürzt

- Keine Wahl von Fragenanzahl und Zeit (Nutzerwunsch, damit Gegner dieselben Einstellungen haben).
- Lernstand nur in diesem Browser (`localStorage`). Löscht man die Browserdaten, ist er weg. Abgleich zwischen Geräten kommt mit den Konten.
- Linkcheck prüft keine `#Anker` (ADR-0012). Einige Markdown-Stilregeln sind aus (deutsche Prosa, breite Tabellen).
