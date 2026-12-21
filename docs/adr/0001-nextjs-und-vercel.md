# ADR-0001: Next.js als App-Framework, Deploy auf Vercel

- **Status:** angenommen
- **Datum:** 2026-12-21
- **Entschieden von:** Nutzer

## Kontext
Die App braucht Server-Logik (Duell, Vorschaukarten für Einladungslinks, Sprach-Routing) und soll einfach deploybar sein.

## Entscheidung
Next.js (App Router) in `apps/web`, Deploy auf Vercel per git push. Später Capacitor für iOS und Android.

## Alternativen
Vite als reine Browser-App. Verworfen, weil die Server-Funktionen und die Vorschaukarten fehlen.

## Folgen
Capacitor muss später die deployte Seite oder einen statischen Export laden. Risiko: Apple-Richtlinie 4.2. Abhilfe: native Extras wie Push und Haptik.
