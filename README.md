# Bommel Games

Die Seite zu den Spielen, die meine drei Töchter und ich zusammen machen. Das erste ist [Kerker](https://www.kerker.app).

Gebaut mit [Astro](https://astro.build). Heraus kommen reines HTML und CSS, ohne Cookies und ohne Dateien von anderen Anbietern.

## Ändern

Einmal einrichten, mit Node aus `.nvmrc` und [pnpm](https://pnpm.io/installation):

```sh
pnpm install
cp .env.example .env
```

1. `pnpm dev` starten und <http://localhost:4321> öffnen. Änderungen siehst du sofort.
2. Branch pushen und PR öffnen. Mit dem Merge nach `main` stellt GitHub Actions die Seite online.

| Was | Wo |
| --- | --- |
| Startseite, Impressum, Datenschutz | `src/pages/` |
| Farben und Schrift | `src/styles/site.css` |
| Bilder und Schriftdatei | `src/assets/` |
| Die drei Bommel | gezeichnet von `src/assets/bommel/draw.py`, aufgehängt in `src/components/Bommel.astro` |
| Ein neues Spiel | in `src/pages/index.astro` ein weiteres `<Game>` einfügen |

Bilder kommen in voller Größe nach `src/assets/`. Astro macht daraus kleinere für Handys.

## Impressum und Datenschutz

Name, Anschrift und E-Mail stehen nicht im Repo. Auf deinem Rechner stehen dort die erfundenen Angaben aus `.env`, beim
Veröffentlichen die echten. Fehlt eine, bricht der Lauf ab, und die Seite bleibt, wie sie ist.

Sie liegen als Secrets im Repo (_Settings → Secrets and variables → Actions_), damit sie auch nicht in den öffentlichen Protokollen
auftauchen: `OPERATOR_NAME`, `OPERATOR_STREET`, `OPERATOR_CITY`, `OPERATOR_COUNTRY`, `OPERATOR_EMAIL`.

## Eigene Domain verbinden

1. _Settings → Pages → Custom domain_: `bommelgames.de` eintragen und beim Anbieter die
   [DNS-Einträge von GitHub](https://docs.github.com/de/pages/configuring-a-custom-domain-for-your-github-pages-site) setzen.
2. _Enforce HTTPS_ einschalten.
3. _Actions → Veröffentlichen → Run workflow_: Die Seite wird für die neue Adresse gebaut. Erst dort dürfen Suchmaschinen sie
   aufnehmen, vorher steht `noindex` darin.

## Lizenzen

- Bild und Schriftzug von Kerker (`src/assets/`): [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.de), „Kerker
  (https://kerker.app)“
- Schrift Outfit: SIL Open Font License, Text in `src/assets/fonts/`
