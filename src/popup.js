import {
    findRecipe, cleanRecipe, mealieEndpoint, recipeEndpoint, originPattern,
    sourceUrl, duplicateSearchEndpoint, recipePageUrl, apiUrl, recipePatch, parseRules, DEFAULT_RULES, previewInfo,
} from "./recipe.js";
import { msg } from "./i18n.js";

const nameEl = document.getElementById("recipe-name");
const importBtn = document.getElementById("import");
const statusEl = document.getElementById("status");
const noticeEl = document.getElementById("notice");
// Visible from the start as a placeholder; hidden only when the page has no image.
const imageEl = document.getElementById("preview-image");

const settingsBtn = document.getElementById("settings");
settingsBtn.title = msg("settingsButton");
settingsBtn.setAttribute("aria-label", msg("settingsButton"));
settingsBtn.addEventListener("click", () => chrome.runtime.openOptionsPage());

let recipe = null;
let pageHtml = null;
let pageUrl = null;

// Returns { url, headers, rules } or throws a message the user can act on.
async function mealieConfig() {
    const { mealieUrl, mealieToken, cleanupRules } = await chrome.storage.local.get(["mealieUrl", "mealieToken", "cleanupRules"]);
    if (!mealieUrl || !mealieToken) throw new Error(msg("notConfigured"));
    // Without host permission the browser blocks the request (CORS).
    if (!(await chrome.permissions.contains({ origins: [originPattern(mealieUrl)] }))) {
        throw new Error(msg("noHostPermission"));
    }
    return {
        url: mealieUrl,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${mealieToken}` },
        rules: parseRules(cleanupRules ?? DEFAULT_RULES),
    };
}

// Shows "<text> <link>" in the coloured box at the top (kind "ok" or "warn"); the link opens in a new tab.
async function showRecipeLink(config, kind, text, slug) {
    let groupSlug;
    try {
        const res = await fetch(apiUrl(config.url, "users/self"), { headers: config.headers });
        if (res.ok) groupSlug = (await res.json()).groupSlug;
    } catch { /* link falls back to the Mealie 1 path */ }
    const link = document.createElement("a");
    link.href = recipePageUrl(config.url, slug, groupSlug);
    link.textContent = msg("openInMealie");
    link.addEventListener("click", event => {
        event.preventDefault();
        chrome.tabs.create({ url: link.href });
    });
    link.textContent += " →";
    noticeEl.className = `notice ${kind}`;
    noticeEl.replaceChildren(text, link);
    noticeEl.hidden = false;
}

// Mealie's full category/tag objects by id; PATCH needs them complete, not just names.
const organizers = new Map();
let organizersReady; // promise; a quick click on import must not drop the remembered selection

async function loadOrganizers(config) {
    const { rememberSelection, savedOrganizerIds = [] } = await chrome.storage.local.get(["rememberSelection", "savedOrganizerIds"]);
    document.getElementById("remember").checked = Boolean(rememberSelection);
    for (const kind of ["categories", "tags"]) {
        const res = await fetch(apiUrl(config.url, `organizers/${kind}?perPage=-1&orderBy=name&orderDirection=asc`), { headers: config.headers });
        if (!res.ok) continue;
        const list = document.getElementById(kind);
        for (const item of (await res.json()).items || []) {
            organizers.set(item.id, item);
            const box = document.createElement("input");
            box.type = "checkbox";
            box.value = item.id;
            box.checked = Boolean(rememberSelection) && savedOrganizerIds.includes(item.id);
            const label = document.createElement("label");
            label.append(box, item.name);
            list.append(label);
        }
    }
    document.getElementById("organizers").hidden = organizers.size === 0;
    showPicked();
}

// Writes the chosen names into each collapsed picker's title, e.g. "Categories · Main course, Quick".
function showPicked() {
    for (const kind of ["categories", "tags"]) {
        const summary = document.getElementById(kind).previousElementSibling;
        summary.querySelector(".picked").textContent = checked(kind).map(item => item.name).join(", ");
    }
}

// One listener for all checkboxes (event delegation): store the selection whenever it changes.
document.getElementById("organizers").addEventListener("change", () => {
    const remember = document.getElementById("remember").checked;
    const ids = [...document.querySelectorAll(".checklist input:checked")].map(box => box.value);
    chrome.storage.local.set({ rememberSelection: remember, savedOrganizerIds: remember ? ids : [] });
    showPicked();
});

const checked = kind => [...document.querySelectorAll(`#${kind} input:checked`)].map(box => organizers.get(box.value));

// Shows image, servings, time and the ingredients exactly as they will be sent (after cleanup rules).
async function showPreview() {
    const { cleanupRules } = await chrome.storage.local.get("cleanupRules");
    let rules;
    try {
        rules = parseRules(cleanupRules ?? DEFAULT_RULES);
    } catch {
        rules = parseRules(DEFAULT_RULES);
    }
    // Counts from the page's recipe (without our added times step), ingredients as they will be sent.
    const info = previewInfo(recipe);
    info.ingredients = previewInfo(cleanRecipe(recipe, pageUrl, rules)).ingredients;

    if (info.image) {
        imageEl.src = info.image;
        imageEl.addEventListener("error", () => { imageEl.hidden = true; });
    } else {
        imageEl.hidden = true;
    }
    const meta = [
        info.servings && msg("servings", [String(info.servings)]),
        info.totalTime,
        msg("steps", [String(info.steps)]),
    ].filter(Boolean);
    const metaEl = document.getElementById("recipe-meta");
    metaEl.textContent = meta.join(" · ");
    metaEl.hidden = false;

    const details = document.getElementById("preview-ingredients");
    details.querySelector("summary").textContent = msg("ingredients", [String(info.ingredients.length)]);
    details.querySelector("ul").replaceChildren(...info.ingredients.map(text => {
        const li = document.createElement("li");
        li.textContent = text;
        return li;
    }));
    details.hidden = info.ingredients.length === 0;
}

async function checkDuplicate(config) {
    try {
        const res = await fetch(duplicateSearchEndpoint(config.url, pageUrl), { headers: config.headers });
        if (!res.ok) return;
        const [existing] = (await res.json()).items || [];
        if (!existing) return;
        importBtn.textContent = msg("importAnyway");
        importBtn.classList.add("secondary");
        await showRecipeLink(config, "warn", msg("alreadyInMealie"), existing.slug);
    } catch { /* duplicate check is best effort; importing still works */ }
}

async function load() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    // No URL means the browser does not let extensions read this tab (new tab, chrome:// pages, the store).
    if (!tab?.url) {
        imageEl.hidden = true;
        nameEl.textContent = msg("pageUnreadable");
        return;
    }
    pageUrl = sourceUrl(tab.url);
    let page;
    try {
        // Runs inside the page, so it sees the real DOM the shop rendered (no bot protection issue).
        const [result] = await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            func: () => ({
                ld: [...document.querySelectorAll('script[type="application/ld+json"]')].map(s => s.textContent),
                html: document.documentElement.outerHTML,
                title: document.title,
            }),
        });
        page = result.result;
    } catch (e) {
        imageEl.hidden = true;
        nameEl.textContent = msg("pageUnreadable");
        return;
    }
    recipe = findRecipe(page.ld);
    if (recipe) {
        nameEl.textContent = recipe.name || msg("unnamedRecipe");
        nameEl.classList.remove("muted");
        await showPreview();
    } else {
        // No recipe JSON-LD: let Mealie's own parser try the full HTML.
        pageHtml = page.html;
        imageEl.hidden = true;
        nameEl.textContent = msg("noRecipeData", [page.title || msg("thisPage")]);
    }
    importBtn.disabled = false;
    let config;
    try {
        config = await mealieConfig();
    } catch {
        return; // not configured yet; the import button shows the reason
    }
    organizersReady = loadOrganizers(config).catch(() => {});
    await Promise.all([checkDuplicate(config), organizersReady]);
}

importBtn.addEventListener("click", async () => {
    importBtn.disabled = true;
    statusEl.textContent = msg("sending");
    try {
        const config = await mealieConfig();
        const res = await fetch(mealieEndpoint(config.url), {
            method: "POST",
            headers: config.headers,
            body: JSON.stringify({
                includeTags: false,
                data: recipe ? JSON.stringify(cleanRecipe(recipe, pageUrl, config.rules)) : pageHtml,
                url: pageUrl,
            }),
        });
        if (!res.ok) {
            const text = (await res.text()).slice(0, 200);
            throw new Error(msg(recipe ? "mealieError" : "mealieErrorNoRecipe", [String(res.status), text]));
        }
        const slug = await res.json();
        await organizersReady;
        // Older Mealie versions ignore "url" in the import, so also set "orgURL" afterwards,
        // together with the chosen categories and tags.
        const patch = await fetch(recipeEndpoint(config.url, slug), {
            method: "PATCH",
            headers: config.headers,
            body: JSON.stringify(recipePatch(pageUrl, checked("categories"), checked("tags"))),
        }).catch(e => ({ ok: false, status: e.message })); // the recipe exists: an error here must not invite a second import
        await showRecipeLink(config, patch.ok ? "ok" : "warn", patch.ok ? msg("imported") : msg("importedPatchFailed", [String(patch.status)]), slug);
        statusEl.textContent = "";
    } catch (e) {
        statusEl.textContent = `❌ ${e.message}`;
        importBtn.disabled = false;
    }
});

load();
