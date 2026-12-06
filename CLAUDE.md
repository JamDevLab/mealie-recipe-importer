# Mealie Recipe Importer

Browser extension (Chrome and Firefox, Manifest V3) that reads the recipe from the open page and imports it into a self-hosted Mealie server. Profile: single-file-web, adapted for a browser extension (JamDevLab playbook, `~/workspace/01-opensource-playbook`).

## Commands

```bash
npm test                 # run before reporting anything as done
npm run icons            # icons/*.png from docs/icon.svg
npm run screenshots      # docs/screenshots/{en,de}/ with demo data
npm run social           # regenerate docs/social-preview.png (after screenshots)
```

No build step: the folder itself is the extension. The release ZIP is built in `.github/workflows/release.yml`; the signed XPI follows via `.github/workflows/firefox-xpi.yml` (also runnable by hand when Mozilla's approval took longer, uses `tools/amo.mjs`).

## Structure

- `src/recipe.js`: pure logic (find the JSON-LD recipe, cleanup rules, preview data, Mealie URLs), no browser APIs, every function tested in `test/`.
- `src/popup.*`: reads JSON-LD/HTML from the tab via `scripting.executeScript`, posts to `/api/recipes/create/html-or-json`, then PATCHes `orgURL`, categories and tags.
- `src/options.*`: Mealie address, token, cleanup rules; requests the host permission for the Mealie origin.
- `src/i18n.js` + `_locales/{en,de}/messages.json`: all UI texts.
- `src/style.css`: the only place for colors and spacing (accent `#e58325`).

## Must not break

- `browser_specific_settings.gecko.id` (`mealie-recipe-importer@jamdevlab`): Firefox updates and AMO signing depend on it.
- Storage keys in `chrome.storage.local` (`mealieUrl`, `mealieToken`, `cleanupRules`, `rememberSelection`, `savedOrganizerIds`): renaming loses users' settings.
- Version must match in `manifest.json` and `package.json` (a test checks it); AMO rejects a version it has already signed.
- The token stays in `storage.local`, never `storage.sync`.

## Domain rules

- Mealie API: categories are set with `recipeCategory`, tags with `tags`, both as full objects from `/api/organizers/...`. The duplicate search filters on `org_url`.
- Do not use the Mealie logo: the name already contains "Mealie", the logo would make the extension look official.

## Exceptions to the playbook

- No profile for browser extensions yet; single-file-web is the closest. Tests import `src/recipe.js` as an ES module instead of reading a `<script id="core">` block.
- The UI language follows the browser language (`_locales`), there is no switch inside the extension.
- Release assets are a ZIP and a signed XPI with the version in the name (no fixed `releases/latest/download/` name).
- `tools/chrome.mjs`, `make-icons.mjs` and `make-screenshots.mjs` are project scripts next to the template `make-social.mjs`.
