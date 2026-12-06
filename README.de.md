<div align="center">

<img src="docs/icon.svg" width="96" alt="">

# Mealie Recipe Importer

### Any recipe page into Mealie

[English](README.md) · **Deutsch**

[![Release](https://img.shields.io/github/v/release/JamDevLab/mealie-recipe-importer)](https://github.com/JamDevLab/mealie-recipe-importer/releases/latest)
[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-blue)](LICENSE)
[![CI](https://github.com/JamDevLab/mealie-recipe-importer/actions/workflows/ci.yml/badge.svg)](https://github.com/JamDevLab/mealie-recipe-importer/actions/workflows/ci.yml)

</div>

Eine Browser-Erweiterung für Chrome und Firefox, die das Rezept der geöffneten Seite ausliest und in deinen selbst gehosteten [Mealie](https://mealie.io)-Server importiert. Viele Shops und Rezeptseiten sperren den eingebauten URL-Scraper von Mealie. Diese Erweiterung läuft in deinem Browser und sieht die Seite deshalb genau so wie du.

![Rezeptseite mit dem Popup der Erweiterung: Vorschau, Kategorien und Tags](docs/screenshots/de/overview.png)

## Funktionen

- Funktioniert auf Seiten, die Mealies Scraper sperren: Die Erweiterung liest das schema.org-Rezept (JSON-LD) aus dem offenen Tab. Seiten ohne JSON-LD gehen als HTML an Mealie, dann versucht es Mealies eigener Parser.
- Das Popup zeigt eine Vorschau mit Bild, Portionen, Zeit und den Zutaten, so wie sie importiert werden.
- Bereinigungsregeln in den Einstellungen ändern die Zutaten vor dem Import, ein regulärer Ausdruck pro Zeile. Die Standardregel macht aus `600.0 g` ein `600 g`; eigene Regeln kannst du ergänzen, zum Beispiel um den Markennamen eines Shops vor dem Produkt zu entfernen.
- Du wählst vor dem Import deine eigenen Mealie-Kategorien und -Tags. Auf Wunsch merkt sich die Erweiterung die Auswahl für das nächste Rezept.
- Ist die Seite schon in Mealie, sagt das Popup das und verlinkt das Rezept.
- Die Original-URL landet in Mealie, und nach dem Import verlinkt das Popup das neue Rezept.
- Die Texte sind deutsch oder englisch, je nach Browsersprache.

## Datenschutz

- Keine Werbung, kein Tracking, keine Statistik. Das Rezept geht nur an den Mealie-Server, den du einträgst.
- Der API-Token bleibt im lokalen Speicher der Erweiterung und wird nicht synchronisiert.
- Die Erweiterung liest eine Seite nur, wenn du auf ihr Symbol klickst, und bekommt nur Zugriff auf die Adresse deines Mealie-Servers.

## Schnellstart

1. Erweiterung in Firefox oder Chrome installieren (siehe [Installation](#installation)).
2. In Mealie einen API-Token anlegen und ihn mit der Mealie-Adresse in den Einstellungen der Erweiterung eintragen (siehe [Einrichtung](#einrichtung)).
3. Rezeptseite öffnen, auf das Symbol der Erweiterung klicken, dann auf *Importieren*.

## Installation

Lade die neueste Version von der [Release-Seite](https://github.com/JamDevLab/mealie-recipe-importer/releases/latest): `mealie-recipe-importer-X.Y.Z.xpi` für Firefox, `mealie-recipe-importer-X.Y.Z.zip` für Chrome, Edge und Brave. Zum Prüfen des Downloads legst du `SHA256SUMS.txt` aus demselben Release daneben und führst `sha256sum -c SHA256SUMS.txt` aus.

### Firefox (ab Version 140)

1. In Firefox `about:addons` öffnen.
2. Auf das Zahnrad klicken, *Add-on aus Datei installieren…* wählen und die `.xpi`-Datei auswählen. Die Datei ins Firefox-Fenster zu ziehen geht auch.
3. Mit *Hinzufügen* bestätigen.
4. Optional: in der Symbolleiste auf das Puzzle-Symbol klicken, dann auf das Zahnrad neben *Mealie Recipe Importer* und *An Symbolleiste anheften* wählen.

Mozilla hat die Datei signiert, deshalb bleibt die Erweiterung auch nach einem Neustart installiert. Für ein Update installierst du die neue `.xpi` genauso. Bei einer neuen Version kommt die `.xpi` manchmal einige Stunden nach dem ZIP, weil sie auf Mozillas Signatur wartet.

### Chrome, Edge und Brave

Chrome installiert Erweiterungen ohne Nachfrage nur aus dem eigenen Store, deshalb wird diese als „entpackte“ Erweiterung geladen:

1. Die `.zip` in einen Ordner entpacken, den du behältst, zum Beispiel `Dokumente/mealie-recipe-importer`. Der Browser lädt die Erweiterung aus diesem Ordner; löschst du ihn, ist sie weg.
2. `chrome://extensions` öffnen (Edge: `edge://extensions`, Brave: `brave://extensions`).
3. Oben rechts den *Entwicklermodus* einschalten.
4. Auf *Entpackte Erweiterung laden* klicken und den entpackten Ordner wählen (den mit der `manifest.json` darin).
5. Optional: in der Symbolleiste auf das Puzzle-Symbol klicken und die Erweiterung anheften.

Für ein Update ersetzt du den Inhalt des Ordners durch die neue `.zip` und klickst in `chrome://extensions` auf der Karte der Erweiterung auf den Pfeil zum Neuladen. Deine Einstellungen bleiben erhalten.

## Einrichtung

1. In Mealie dein Profil öffnen (Klick auf deinen Avatar), zu *API-Tokens* gehen, einen Namen wie `Recipe Importer` eingeben und auf *Generieren* klicken. Den Token gleich kopieren, Mealie zeigt ihn nur einmal.
2. Auf das Symbol der Erweiterung klicken, dann auf *Einstellungen* (oder in Firefox: `about:addons` → die Erweiterung → *Einstellungen*).
3. Die Mealie-Adresse genau so eintragen, wie sie in der Adressleiste des Browsers steht, zum Beispiel `http://mealie.local:9000`, und den Token einfügen.
4. Auf *Speichern* klicken. Der Browser fragt, ob die Erweiterung auf diese Adresse zugreifen darf. Erlaube es, sonst erreicht die Erweiterung Mealie nicht.

| Einstellung | Bedeutung |
|---|---|
| Mealie-Adresse | z. B. `http://mealie.local:9000` |
| API-Token | aus Mealie → Profil → API-Tokens |
| Bereinigung der Zutaten | `Suchmuster => Ersatz` pro Zeile (regulärer Ausdruck, `$1` für Gruppen); ohne `=>` wird der Treffer gelöscht, `#` leitet einen Kommentar ein |

![Einstellungen](docs/screenshots/de/settings.png)

## Entwicklung

Voraussetzungen: Node.js 20 oder neuer (nur für Tests und Skripte, keine npm-Pakete), Google Chrome oder Chromium für die Grafiken.

```sh
npm test
```

Den Ordner selbst als entpackte Erweiterung laden (Chrome: *Entpackte Erweiterung laden*, Firefox: `about:debugging` → *Temporäres Add-on laden* → `manifest.json`); es gibt keinen Build-Schritt.

### Screenshots und Grafiken

```sh
npm run icons
npm run screenshots
npm run social
```

Die Icons entstehen aus `docs/icon.svg`. Die Screenshots zeigen das echte Popup mit Demo-Daten und einer nachgebildeten Browser-API, gerendert in headless Chrome.

### Release

Version in `manifest.json` und `package.json` erhöhen, beide CHANGELOGs ergänzen, Tag `vX.Y.Z` setzen. Der Release-Workflow führt die Tests aus und veröffentlicht die ZIP sofort mit Prüfsummen. Danach reicht `firefox-xpi.yml` dieselben Dateien bei addons.mozilla.org ein (ungelistet; braucht die Secrets `AMO_JWT_ISSUER` und `AMO_JWT_SECRET`), wartet bis knapp sechs Stunden und hängt die signierte XPI an. Dauert es bei Mozilla länger, startest du ihn später erneut: Actions → Firefox XPI → Run workflow, mit dem Tag.

### Projektstruktur

- `src/recipe.js`: reine Logik (Rezepterkennung, Bereinigung, Mealie-URLs), getestet in `test/`
- `src/popup.*`, `src/options.*`: Popup und Einstellungsseite
- `_locales/`: englische und deutsche Texte
- `tools/`: Skripte für Icons, Screenshots und Social Preview

## Mitwirken

Issues und Pull Requests sind willkommen, siehe [CONTRIBUTING.md](CONTRIBUTING.md) und den [Verhaltenskodex](CODE_OF_CONDUCT.md). Sicherheitsprobleme bitte vertraulich melden, wie in [SECURITY.md](SECURITY.md) beschrieben.

## KI-Unterstützung

Dieses Projekt wurde mit Hilfe von KI-Werkzeugen (Claude von Anthropic) entwickelt. Der Maintainer hat die Anforderungen festgelegt, die Designentscheidungen getroffen und die Ergebnisse geprüft und getestet. Der Code ist durch automatische Tests abgedeckt (`npm test`), aber nicht unabhängig geprüft. Prüfe ihn selbst oder lass ihn prüfen, bevor du ihn mit deinem Mealie-API-Token nutzt. Fehler bitte als Issue, Sicherheitslücken privat melden (siehe [SECURITY.md](SECURITY.md)).

## Lizenz

Mealie Recipe Importer steht unter der [GNU Affero General Public License v3.0](LICENSE) oder später (AGPL-3.0-or-later). Copyright (C) 2026 JamDevLab.

### Marken

Mealie ist ein unabhängiges Open-Source-Projekt. Diese Erweiterung steht in keiner Verbindung zu Mealie oder zu den Rezeptseiten und wird von ihnen nicht unterstützt.
