import { mealieEndpoint, originPattern, parseRules, DEFAULT_RULES, checkConnection } from "./recipe.js";
import { msg } from "./i18n.js";

const urlEl = document.getElementById("url");
const tokenEl = document.getElementById("token");
const rulesEl = document.getElementById("rules");
const statusEl = document.getElementById("status");

// storage.local, not sync: the token should not travel through browser sync.
chrome.storage.local.get(["mealieUrl", "mealieToken", "cleanupRules"]).then(({ mealieUrl, mealieToken, cleanupRules }) => {
    urlEl.value = mealieUrl || "";
    tokenEl.value = mealieToken || "";
    rulesEl.value = cleanupRules ?? DEFAULT_RULES;
});

document.getElementById("reset-rules").addEventListener("click", () => {
    rulesEl.value = DEFAULT_RULES;
});

document.getElementById("form").addEventListener("submit", event => {
    event.preventDefault();
    const url = urlEl.value.trim();
    try {
        mealieEndpoint(url);
    } catch {
        statusEl.textContent = `❌ ${msg("invalidAddress")}`;
        return;
    }
    try {
        parseRules(rulesEl.value);
    } catch (e) {
        statusEl.textContent = `❌ ${e.message}`;
        return;
    }
    // permissions.request must run directly in the click handler, before any await (Firefox drops the user gesture otherwise).
    chrome.permissions.request({ origins: [originPattern(url)] }).then(async granted => {
        await chrome.storage.local.set({ mealieUrl: url, mealieToken: tokenEl.value.trim(), cleanupRules: rulesEl.value });
        statusEl.textContent = granted
            ? msg("saved")
            : msg("savedNoPermission");
    });
});

// Tests the address and token in the form (not yet saved ones), with the same permission request as saving.
const checkResult = document.getElementById("check-result");
document.getElementById("check").addEventListener("click", () => {
    const url = urlEl.value.trim();
    try {
        mealieEndpoint(url);
    } catch {
        checkResult.textContent = `❌ ${msg("invalidAddress")}`;
        return;
    }
    checkResult.textContent = msg("checking");
    // Before any await, like on save (user gesture).
    chrome.permissions.request({ origins: [originPattern(url)] }).then(async granted => {
        if (!granted) {
            checkResult.textContent = msg("connectionNoPermission");
            return;
        }
        const [key, subs] = await checkConnection(url, tokenEl.value.trim());
        checkResult.textContent = msg(key, subs);
    });
});

// About line: version from the manifest, licence, copyright and a link to the source code.
{
    const source = Object.assign(document.createElement("a"), { href: "https://github.com/JamDevLab/mealie-recipe-importer", textContent: msg("sourceCode"), target: "_blank", rel: "noopener" });
    document.getElementById("about").append(`${msg("extName")} ${chrome.runtime.getManifest().version} · AGPL-3.0-or-later · Copyright (C) 2026 JamDevLab · `, source);
}
