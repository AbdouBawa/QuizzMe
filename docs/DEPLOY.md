# Deploy: Schritt für Schritt

Macht der Nutzer selbst, weil dafür Konten nötig sind (Vercel Hobby und Convex Free, beide kostenlos). Danach baut jeder Push auf `main` die Seite neu.

## Einmal einrichten

1. **Convex:** Auf <https://dashboard.convex.dev> anmelden und ein Projekt „quizzme“ anlegen.
2. Im Projekt zum **Production**-Deployment wechseln, dann **Settings** öffnen und einen **Production Deploy Key** erzeugen. Kopieren und nirgends einchecken.
3. **Vercel:** Auf <https://vercel.com/new> anmelden und das GitHub-Repo importieren.
4. **Root Directory** auf `apps/web` stellen. Den Build-Befehl nicht ändern, er steht in `apps/web/vercel.json`.
5. Unter **Environment Variables** `CONVEX_DEPLOY_KEY` mit dem Schlüssel anlegen, nur für **Production**.
6. **Deploy** klicken.

## Prüfen

1. Seite öffnen, ein Spiel gegen den Bot starten.
2. Zurück, „Freund einladen“, den Link auf einem zweiten Gerät (oder in einem privaten Fenster) öffnen und beitreten.

## Was beim Bauen passiert

`scripts/vercel-build.mjs` ruft `npx convex deploy` auf. Das spielt die Server-Funktionen ein und baut danach die Web-App mit der passenden `NEXT_PUBLIC_CONVEX_URL`. Diese Variable also nicht selbst anlegen.

Fehlt `CONVEX_DEPLOY_KEY`, wird nur die Web-App gebaut: Das Spiel gegen den Bot geht, Online-Duelle melden „noch nicht eingerichtet“. So sind auch die Vorschau-Builds anderer Branches.
