# Bommel Games

Die Seite zu den Spielen, die meine drei Töchter und ich zusammen machen. Das erste ist [Kerker](https://www.kerker.app).

Reines HTML und CSS in [`site/`](site), ohne Bauwerkzeug, ohne Cookies und ohne Dateien von anderen Anbietern.

## Ändern

1. Datei in `site/` ändern und im Browser ansehen: `python3 -m http.server --directory site`, dann <http://localhost:8000>.
2. Branch pushen und PR öffnen. Mit dem Merge nach `main` stellt GitHub Actions die Seite online.

Ein neues Spiel bekommt in `site/index.html` einen eigenen Abschnitt `<section class="game">`.

## Impressum und Datenschutz

Name, Anschrift und E-Mail stehen nicht im Repo, dort sind nur Platzhalter wie `${OPERATOR_NAME}`. Beim Veröffentlichen setzt
[`fill-operator.sh`](fill-operator.sh) die Werte ein. Fehlt einer, bricht der Lauf ab, und die Seite bleibt, wie sie ist.

Sie liegen als Secrets im Repo (_Settings → Secrets and variables → Actions_), damit sie auch nicht in den öffentlichen Protokollen
auftauchen: `OPERATOR_NAME`, `OPERATOR_STREET`, `OPERATOR_CITY`, `OPERATOR_COUNTRY`, `OPERATOR_EMAIL`.

## Eigene Domain verbinden

1. _Settings → Pages → Custom domain_: Domain eintragen und beim Anbieter die
   [DNS-Einträge von GitHub](https://docs.github.com/de/pages/configuring-a-custom-domain-for-your-github-pages-site) setzen.
2. _Enforce HTTPS_ einschalten.
3. In `site/index.html` die Zeile `<meta name="robots" content="noindex" />` löschen. Bis dahin sollen Suchmaschinen die Seite nicht
   aufnehmen.

## Lizenzen

- Bild und Schriftzug von Kerker (`site/images/`): [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.de), „Kerker
  (https://kerker.app)“
- Schriften Bagel Fat One und Figtree: SIL Open Font License, Texte in `site/fonts/`
