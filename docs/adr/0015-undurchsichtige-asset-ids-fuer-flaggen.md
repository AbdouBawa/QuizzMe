# ADR-0015: Undurchsichtige Asset-IDs für Flaggen

- **Status:** angenommen
- **Datum:** 2026-12-21
- **Entschieden von:** KI (Hauptsitzung hat den Plan geprüft)

## Kontext
Die Flaggenfrage zeigt ein Bild. Hieße die Datei `de.svg`, stünde die Lösung im Netzwerkverkehr und in der Live-Ansicht. Die Regel aus `docs/HANDOVER.md` lautet aber: Die Lösung verlässt den Server erst nach dem Ende der Runde.

## Entscheidung
Jede Flagge bekommt eine zufällige, feste ID aus 12 Zeichen. Der Client sieht nur `{ kind: "flag-asset", asset }` und lädt `/fa/<asset>.svg`.

- `scripts/flag-assets.mjs` erzeugt `packages/backend/convex/assets.ts` (eingecheckt). Vorhandene IDs bleiben, nur fehlende Länder bekommen eine neue.
- Mit `--copy-svgs <ordner>` kopiert das Skript die SVGs aus `flag-icons` unter der ID in einen Ordner (für die Web-App: `apps/web/public/fa/`).
- Die Umwandlung vom Prompt des Quiz (`{ kind: "flag", code }`) in den Draht-Prompt (`WirePrompt`) passiert nur auf dem Server (`convex/registry.ts`).

## Alternativen
- Ländercode im Dateinamen: Lösung offen sichtbar.
- Pro Duell neue IDs oder Bilder als Daten-URL: deutlich mehr Aufwand und Datenmenge, schützt aber auch nicht vor Bildvergleich.

## Folgen
- **Restrisiko, bewusst akzeptiert:** Die IDs sind fest. Wer alle Flaggen einmal herunterlädt und mit den Originalen vergleicht, kann sich eine Nachschlagetabelle bauen. Gegen gezieltes Schummeln mit Werkzeugen schützt das nicht. Es verhindert nur, dass die Lösung im JSON oder im Dateinamen steht.
- Die Lösung (Item-ID) steht vor dem Ende der Runde nie im JSON, außer als eine von mehreren Antwortmöglichkeiten bei Auswahlfragen. Das prüft `packages/backend/tests/duel-security.test.ts`.
- Neues Land: Skript erneut laufen lassen, `assets.ts` einchecken.

## Nachtrag T7 (2026-12-22)
Die SVGs unter `apps/web/public/fa/` werden nicht eingecheckt. `scripts/copy-flags.mjs` kopiert sie vor `dev` und `build` nach den IDs aus `assets.ts`, wie schon die anderen Flaggen.

Die Originale aus `flag-icons` nennen das Land auch im Inhalt: in den IDs (`id="flag-icons-sz"`, `url(#sz-a)`) und teils in `aria-label`. `scripts/neutral-svg.mjs` benennt die IDs samt Verweisen in `a0`, `a1` … um und entfernt `aria-label`. `copy-flags.mjs` und `flag-assets.mjs --copy-svgs` nutzen beide diese Funktion. `scripts/tests/neutral-svg.test.ts` prüft alle Flaggen. Das Bild selbst bleibt erkennbar, das Restrisiko von oben gilt weiter.
