# Bommel Games

Die Seite zu den Spielen, die meine drei Töchter und ich zusammen machen. Das erste ist [Kerker](https://www.kerker.app).

Gebaut mit [Astro](https://astro.build). Heraus kommen HTML, CSS und ein kleines Skript für die Bommel, ohne Cookies und ohne
Dateien von anderen Anbietern.

## Ändern

Einmal einrichten, mit Node aus `.nvmrc` und [pnpm](https://pnpm.io/installation):

```sh
pnpm install
cp .env.example .env
```

1. `pnpm dev` starten und <http://localhost:4321> öffnen. Änderungen siehst du sofort.
   `pnpm build` prüft den Code und baut die Seite so, wie sie online geht.
2. Branch pushen und PR öffnen. Mit dem Merge nach `main` stellt GitHub Actions die Seite online.

| Was | Wo |
| --- | --- |
| Startseite, Impressum, Datenschutz | `src/pages/` |
| Farben und Schrift | `src/styles/site.css` |
| Bilder und Schriftdatei | `src/assets/` |
| Die drei Bommel | aufgehängt in `src/components/Bommel.astro`, der Rest in `src/bommel/` |
| Symbole für Tab und Startbildschirm | gezeichnet von `src/bommel/icon.ts`, ausgegeben von `icon…`, `favicon…` und `manifest…` in `src/pages/` |
| Bild für geteilte Links | `src/assets/share.jpg`, ein Bildschirmfoto des Seitenkopfs mit 1200 × 630 Pixeln |
| Ein neues Spiel | in `src/pages/index.astro` ein weiteres `<Game>` einfügen |

Bilder kommen in voller Größe nach `src/assets/`. Astro macht daraus kleinere für Handys. Die Helden vor dem Kerker sind freigestellt,
ihr Hintergrund ist durchsichtig.

## Die Bommel

Zuerst zeigt die Seite gezeichnete Bommel. Sie stehen als SVG direkt in der Seite und sind sofort da. Danach legt sich ein Bild in WebGL
darüber, das anfangs genauso aussieht und in sechs Sekunden langsam räumlich wird. Damit man den Wechsel nicht sieht, müssen beide
Bilder am Anfang gleich sein: Was die Zeichnung zeigt, steht deshalb in `pompon.ts`, und beide Bilder nehmen es von dort.

| Datei in `src/bommel/` | Aufgabe |
| --- | --- |
| `pompon.ts` | die Form: Blätter, Farben, Licht. Wer den Bommel ändern will, fängt hier an |
| `drawing.ts` | macht daraus beim Bauen die Zeichnung |
| `icon.ts` | macht daraus beim Bauen die Symbole. Für den Browser-Tab gibt es ein eigenes, einfacheres Zeichen |
| `mesh.ts`, `shaders.ts`, `webgl.ts` | machen daraus im Browser das räumliche Bild |
| `pendulum.ts` | rechnet aus, wie ein Bommel am Faden schwingt |
| `swing.ts` | verbindet Maus, Finger und Scrollen mit dem Schwingen |
| `live.ts` | entscheidet, ob und wann das räumliche Bild kommt und wieder geht |

Bei der Zeichnung bleibt es, wenn

- das Gerät keine Grafikkarte, weniger als vier Prozessorkerne oder weniger als 4 GB Speicher meldet,
- jemand Daten sparen oder keine Bewegung sehen will,
- die Bilder zu langsam kommen. Dann zeichnet die Seite erst gröber und kehrt danach zur Zeichnung zurück.

## Impressum und Datenschutz

Name, Anschrift und E-Mail stehen nicht im Repo. Auf deinem Rechner stehen dort die erfundenen Angaben aus `.env`, beim
Veröffentlichen die echten. Fehlt eine, bricht der Lauf ab, und die Seite bleibt, wie sie ist.

Sie liegen als Secrets im Repo (_Settings → Secrets and variables → Actions_), damit sie auch nicht in den öffentlichen Protokollen
auftauchen: `OPERATOR_NAME`, `OPERATOR_STREET`, `OPERATOR_CITY`, `OPERATOR_COUNTRY`, `OPERATOR_EMAIL`.

## Domain

Die Seite läuft unter <https://bommelgames.de>, eingetragen in _Settings → Pages → Custom domain_. Nur dort dürfen Suchmaschinen sie
aufnehmen, unter jeder anderen Adresse steht `noindex` darin.

## Lizenzen

- Bilder und Schriftzug von Kerker (`src/assets/`): [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.de), „Kerker
  (https://kerker.app)“
- Schrift Outfit: SIL Open Font License, Text in `src/assets/fonts/`
