# Changelog

**English** · [Deutsch](CHANGELOG.de.md)

All notable changes are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.1.1] - 2026-12-30

### Fixed

- Recipes whose instructions are a single step or an `ItemList` keep their instructions.
- Times with days, such as `P1DT2H`, are converted correctly.
- Importing right after opening the popup keeps the remembered categories and tags.
- If the connection breaks after the recipe was created, the popup links to it instead of offering to import it again.

### Changed

- The license is now Apache-2.0 (previously AGPL-3.0-or-later). The contributor license agreement (CLA) is dropped. Earlier releases stay under their license.

### Added

- About line in the settings: version, licence, copyright and a link to the source code.

## [1.1.0] - 2026-12-06

### Added

- *Check connection* in the settings: tests address and token and says which of them is wrong.

## [1.0.2] - 2026-12-06

### Added

- Import the recipe of the open page into Mealie (schema.org JSON-LD, full HTML as fallback), for Chrome and Firefox.
- Preview with image, servings, time and the cleaned ingredients.
- Editable ingredient cleanup rules (regular expressions) with defaults for German shops.
- Choose Mealie categories and tags, optionally remembered.
- Duplicate check by original URL, link to the recipe in Mealie.
- English and German user interface.

[Unreleased]: https://github.com/JamDevLab/mealie-recipe-importer/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/JamDevLab/mealie-recipe-importer/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/JamDevLab/mealie-recipe-importer/compare/v1.0.2...v1.1.0
[1.0.2]: https://github.com/JamDevLab/mealie-recipe-importer/releases/tag/v1.0.2
