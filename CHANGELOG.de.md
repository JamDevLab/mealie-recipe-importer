# Changelog

[English](CHANGELOG.md) · **Deutsch**

Alle wichtigen Änderungen stehen hier. Das Format folgt [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), die Versionsnummern folgen [Semantic Versioning](https://semver.org/lang/de/).

## [Unreleased]

## [1.1.1] - 2026-12-30

### Behoben

- Rezepte, deren Anleitung nur aus einem Schritt oder einer `ItemList` besteht, behalten ihre Anleitung.
- Zeiten mit Tagen, etwa `P1DT2H`, werden richtig umgerechnet.
- Wer direkt nach dem Öffnen importiert, behält die gemerkten Kategorien und Schlagwörter.
- Bricht die Verbindung nach dem Anlegen des Rezepts ab, verlinkt das Popup das Rezept und bietet keinen zweiten Import an.

### Geändert

- Die Lizenz ist jetzt Apache-2.0 (vorher AGPL-3.0-or-later). Die Beitragsvereinbarung (CLA) entfällt. Frühere Releases bleiben unter ihrer Lizenz.

### Hinzugefügt

- Info-Zeile in den Einstellungen: Version, Lizenz, Copyright und Link zum Quellcode.

## [1.1.0] - 2026-12-06

### Hinzugefügt

- *Verbindung prüfen* in den Einstellungen: testet Adresse und Token und sagt, was davon nicht stimmt.

## [1.0.2] - 2026-12-06

### Neu

- Rezept der offenen Seite in Mealie importieren (schema.org-JSON-LD, sonst komplettes HTML), für Chrome und Firefox.
- Vorschau mit Bild, Portionen, Zeit und den bereinigten Zutaten.
- Bearbeitbare Bereinigungsregeln für Zutaten (reguläre Ausdrücke) mit Standardregeln für deutsche Shops.
- Mealie-Kategorien und -Tags auswählen, auf Wunsch gemerkt.
- Duplikat-Prüfung über die Original-URL, Link zum Rezept in Mealie.
- Oberfläche auf Englisch und Deutsch.

[Unreleased]: https://github.com/JamDevLab/mealie-recipe-importer/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/JamDevLab/mealie-recipe-importer/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/JamDevLab/mealie-recipe-importer/compare/v1.0.2...v1.1.0
[1.0.2]: https://github.com/JamDevLab/mealie-recipe-importer/releases/tag/v1.0.2
