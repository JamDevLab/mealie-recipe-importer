<div align="center">

<img src="docs/icon.svg" width="96" alt="">

# Mealie Recipe Importer

### Any recipe page into Mealie

**English** · [Deutsch](README.de.md)

[![Release](https://img.shields.io/github/v/release/JamDevLab/mealie-recipe-importer)](https://github.com/JamDevLab/mealie-recipe-importer/releases/latest)
[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-blue)](LICENSE)
[![CI](https://github.com/JamDevLab/mealie-recipe-importer/actions/workflows/ci.yml/badge.svg)](https://github.com/JamDevLab/mealie-recipe-importer/actions/workflows/ci.yml)

</div>

A browser extension for Chrome and Firefox that reads the recipe from the page you have open and imports it into your self-hosted [Mealie](https://mealie.io) server. Many shops and recipe sites block Mealie's own URL scraper. This extension runs in your browser, so it sees the page exactly like you do.

![Recipe page with the extension popup: preview, categories and tags](docs/screenshots/en/overview.png)

## Features

- Works on sites that block Mealie's scraper: the extension reads the schema.org recipe (JSON-LD) from the open tab. Pages without one go to Mealie as HTML, and Mealie's own parser tries to read them.
- The popup shows a preview with image, servings, time and the ingredients as they will be imported.
- Cleanup rules in the settings change the ingredients before the import, one regular expression per line. The default rule turns `600.0 g` into `600 g`; add your own, for example to remove a shop's brand name in front of the product.
- You pick your own Mealie categories and tags before importing. The extension can remember the choice for the next recipe.
- If the page is already in Mealie, the popup says so and links to the recipe.
- The original URL is stored in Mealie, and after the import the popup links to the new recipe.
- The texts are in English or German, depending on the browser language.

## Privacy

- No ads, no tracking, no analytics. The recipe goes only to the Mealie server you configure.
- The API token stays in the browser's local extension storage and is not synced.
- The extension reads a page only when you click its icon, and it only gets access to your Mealie server's address.

## Quick start

1. Install the extension in Firefox or Chrome (see [Installation](#installation)).
2. Create an API token in Mealie and enter it with your Mealie address in the extension's settings (see [Setup](#setup)).
3. Open a recipe page, click the extension icon, then *Import*.

## Installation

Download the newest version from the [releases page](https://github.com/JamDevLab/mealie-recipe-importer/releases/latest): `mealie-recipe-importer-X.Y.Z.xpi` for Firefox, `mealie-recipe-importer-X.Y.Z.zip` for Chrome, Edge and Brave. To check the download, put `SHA256SUMS.txt` from the same release next to it and run `sha256sum -c SHA256SUMS.txt`.

### Firefox (version 140 or newer)

1. Open `about:addons` in Firefox.
2. Click the gear icon and choose *Install Add-on From File…*, then select the `.xpi` file. Dragging the file into a Firefox window works too.
3. Confirm with *Add*.
4. Optional: click the puzzle icon in the toolbar, then the gear next to *Mealie Recipe Importer*, and choose *Pin to Toolbar*.

Mozilla signed the file, so the extension stays installed after a restart. For an update, install the new `.xpi` the same way. A new release sometimes shows the `.xpi` a few hours later than the ZIP, because it waits for Mozilla's signature.

### Chrome, Edge and Brave

Chrome only installs extensions from its store without asking, so this one is loaded as an "unpacked" extension:

1. Unzip the `.zip` into a folder you keep, for example `Documents/mealie-recipe-importer`. The browser loads the extension from this folder; if you delete it, the extension is gone.
2. Open `chrome://extensions` (Edge: `edge://extensions`, Brave: `brave://extensions`).
3. Switch on *Developer mode* at the top right.
4. Click *Load unpacked* and choose the unzipped folder (the one with `manifest.json` in it).
5. Optional: click the puzzle icon in the toolbar and pin the extension.

For an update, replace the folder's contents with the new `.zip` and click the reload arrow on the extension's card in `chrome://extensions`. Your settings stay.

## Setup

1. In Mealie, open your profile (click your avatar), go to *API Tokens*, enter a name such as `Recipe Importer` and click *Generate*. Copy the token right away; Mealie shows it only once.
2. Click the extension icon, then *Settings* (or in Firefox: `about:addons` → the extension → *Settings*).
3. Enter your Mealie address exactly as it appears in the browser's address bar, for example `http://mealie.local:9000`, and paste the token.
4. Click *Save*. The browser asks whether the extension may access this address; allow it, or the extension cannot reach Mealie.

| Setting | Meaning |
|---|---|
| Mealie address | e.g. `http://mealie.local:9000` |
| API token | from Mealie → profile → API Tokens |
| Ingredient cleanup | `pattern => replacement` per line (regular expression, `$1` for groups); without `=>` the match is deleted, `#` starts a comment |

![Settings](docs/screenshots/en/settings.png)

## Development

Requirements: Node.js 20 or newer (tests and scripts only, no npm packages), Google Chrome or Chromium for the graphics.

```sh
npm test
```

Load the folder itself as an unpacked extension (Chrome: *Load unpacked*, Firefox: `about:debugging` → *Load Temporary Add-on* → `manifest.json`); there is no build step.

### Screenshots and graphics

```sh
npm run icons
npm run screenshots
npm run social
```

Icons come from `docs/icon.svg`. Screenshots use the real popup with demo data and a mocked browser API, rendered in headless Chrome.

### Releasing

Bump the version in `manifest.json` and `package.json`, update both CHANGELOGs, tag `vX.Y.Z`. The release workflow runs the tests and publishes the ZIP with checksums right away. Then `firefox-xpi.yml` submits the same files to addons.mozilla.org (unlisted; needs the secrets `AMO_JWT_ISSUER` and `AMO_JWT_SECRET`), waits up to almost six hours and attaches the signed XPI. If Mozilla takes longer, run it again later: Actions → Firefox XPI → Run workflow, with the tag.

### Project structure

- `src/recipe.js`: pure logic (recipe detection, cleanup, Mealie URLs), tested in `test/`
- `src/popup.*`, `src/options.*`: popup and settings page
- `_locales/`: English and German texts
- `tools/`: icon, screenshot and social preview scripts

## Contributing

Issues and pull requests are welcome, see [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md). Please report security issues privately as described in [SECURITY.md](SECURITY.md).

## AI assistance

This project was developed with the help of AI tools (Claude by Anthropic). The maintainer set the requirements, made the design decisions and reviewed and tested the results. The code is covered by automated tests (`npm test`) but has not been independently audited. Review it yourself, or have it reviewed, before using it with your Mealie API token. Please report bugs as an issue and security vulnerabilities privately (see [SECURITY.md](SECURITY.md)).

## License

Mealie Recipe Importer is licensed under the [GNU Affero General Public License v3.0](LICENSE) or later (AGPL-3.0-or-later). Copyright (C) 2026 JamDevLab.

### Trademarks

Mealie is an independent open-source project. This extension is not affiliated with or endorsed by Mealie or by any of the recipe sites.
