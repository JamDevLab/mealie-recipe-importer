// Pure recipe logic: no browser APIs, so it runs in the popup and in `node --test`.

// Translator with the signature of chrome.i18n.getMessage(key, substitutions); set by the UI and the tests.
let t = key => key;
export function useMessages(getMessage) {
    t = getMessage;
}

// Parses the text of each <script type="application/ld+json"> and returns the first Recipe node.
export function findRecipe(scriptTexts) {
    for (const text of scriptTexts) {
        let data;
        try {
            // Some sites put raw line breaks inside JSON strings, which strict JSON rejects.
            data = JSON.parse(text.replace(/[\u0000-\u001F\u007F]/g, " "));
        } catch {
            continue;
        }
        const recipe = walk(data);
        if (recipe) return recipe;
    }
    return null;
}

function walk(node) {
    if (Array.isArray(node)) {
        for (const item of node) {
            const found = walk(item);
            if (found) return found;
        }
        return null;
    }
    if (!node || typeof node !== "object") return null;
    const type = node["@type"];
    if (type === "Recipe" || (Array.isArray(type) && type.includes("Recipe"))) return node;
    return walk(node["@graph"]) || walk(node.mainEntity);
}

// ISO 8601 duration (PT1H30M) -> readable text in the UI language; anything else is returned unchanged.
export function formatTime(time) {
    if (!time || typeof time !== "string") return null;
    const match = time.match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/);
    if (!match || (!match[1] && !match[2] && !match[3])) return time;
    const hours = Number(match[1] || 0) * 24 + Number(match[2] || 0);
    const minutes = Number(match[3] || 0);
    const parts = [];
    if (hours) parts.push(t(hours === 1 ? "hour" : "hours", [String(hours)]));
    if (minutes) parts.push(t(minutes === 1 ? "minute" : "minutes", [String(minutes)]));
    return parts.join(" ") || null;
}

// Ingredient cleanup rules, one per line: "regex => replacement" (no "=>" means delete the match).
export const DEFAULT_RULES = `# 600.0 g -> 600 g
(\\d)\\.0(?=\\s|$) => $1`;

// Parses the rules text; throws a translated message naming the broken line.
export function parseRules(text) {
    const rules = [];
    text.split("\n").forEach((line, index) => {
        if (!line.trim() || line.trim().startsWith("#")) return;
        const [pattern, replacement = ""] = line.split(/\s*=>\s?/, 2);
        try {
            rules.push({ regex: new RegExp(pattern.trim(), "g"), replacement });
        } catch (e) {
            throw new Error(t("ruleInvalid", [String(index + 1), e.message]));
        }
    });
    return rules;
}

// Applies the cleanup rules and Mealie-friendly fixes; returns a new object.
export function cleanRecipe(recipe, pageUrl, rules = parseRules(DEFAULT_RULES)) {
    const r = structuredClone(recipe);
    r["@context"] ??= "https://schema.org";
    r["@type"] = "Recipe";

    if (Array.isArray(r.recipeIngredient)) {
        r.recipeIngredient = r.recipeIngredient.map(i =>
            rules.reduce((text, rule) => text.replace(rule.regex, rule.replacement), String(i)).replace(/\s{2,}/g, " ").trim()
        );
    }

    const times = ["prepTime", "cookTime", "totalTime"].map(k => formatTime(r[k]));
    const [prep, cook, total] = times;

    // schema.org allows one step or an ItemList instead of an array.
    let steps = r.recipeInstructions?.itemListElement ?? r.recipeInstructions ?? [];
    if (!Array.isArray(steps)) steps = [steps];
    // Step names like "Schritt 1" would end up as Mealie step titles; drop them.
    steps = steps.map(s => (typeof s === "string" ? { "@type": "HowToStep", text: s } : (({ name, ...rest }) => rest)(s)));

    if (prep || cook || total) {
        steps.push({
            "@type": "HowToStep",
            text: t("timesStep", [prep || t("notAvailable"), cook || t("notAvailable"), total || t("notAvailable")]),
        });
    }
    r.recipeInstructions = steps;
    if (pageUrl) r.url = pageUrl;
    return r;
}

// What the popup shows before import. schema.org allows strings, arrays and objects for image and yield.
export function previewInfo(recipe) {
    const first = value => (Array.isArray(value) ? first(value[0]) : value);
    const image = first(recipe.image);
    const steps = Array.isArray(recipe.recipeInstructions) ? recipe.recipeInstructions.length : recipe.recipeInstructions ? 1 : 0;
    return {
        image: typeof image === "object" && image ? image.url : image || null,
        servings: first(recipe.recipeYield) ?? null,
        totalTime: formatTime(recipe.totalTime),
        ingredients: Array.isArray(recipe.recipeIngredient) ? recipe.recipeIngredient : [],
        steps,
    };
}

// Builds the Mealie endpoint from the base URL the user entered.
export function mealieEndpoint(baseUrl) {
    const url = new URL(baseUrl);
    if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error(t("invalidAddress"));
    return url.origin + url.pathname.replace(/\/+$/, "") + "/api/recipes/create/html-or-json";
}

// Any API path, e.g. apiUrl(base, "organizers/tags").
export function apiUrl(baseUrl, path) {
    return mealieEndpoint(baseUrl).replace(/recipes\/create\/html-or-json$/, path);
}

// PATCH body: always the source URL, categories/tags only when chosen, so Mealie's own values stay otherwise.
export function recipePatch(orgURL, categories, tags) {
    const body = { orgURL };
    if (categories.length) body.recipeCategory = categories;
    if (tags.length) body.tags = tags;
    return body;
}

// Endpoint of a single recipe, e.g. for PATCH.
export function recipeEndpoint(baseUrl, slug) {
    return mealieEndpoint(baseUrl).replace(/create\/html-or-json$/, encodeURIComponent(slug));
}

// Page URL without the #fragment, so the same recipe is not stored twice under different anchors.
export function sourceUrl(pageUrl) {
    return pageUrl.split("#")[0];
}

// Search for recipes whose original URL matches. Snake case "org_url" is the database column name
// that Mealie's queryFilter resolves.
export function duplicateSearchEndpoint(baseUrl, pageUrl) {
    const filter = `org_url = "${sourceUrl(pageUrl).replace(/"/g, '\\"')}"`;
    // No trailing slash: Mealie redirects "/api/recipes/", and behind a proxy that redirect can break the request.
    return mealieEndpoint(baseUrl).replace(/\/create\/html-or-json$/, "") + "?perPage=1&queryFilter=" + encodeURIComponent(filter);
}

// Mealie 2+ uses /g/<group>/r/<slug>; Mealie 1 uses /recipe/<slug>.
export function recipePageUrl(baseUrl, slug, groupSlug) {
    const base = mealieEndpoint(baseUrl).replace(/\/api\/recipes\/create\/html-or-json$/, "");
    const s = encodeURIComponent(slug);
    return groupSlug ? `${base}/g/${encodeURIComponent(groupSlug)}/r/${s}` : `${base}/recipe/${s}`;
}

// Match pattern for permissions.request. No port: Firefox rejects ports in match patterns.
export function originPattern(baseUrl) {
    const url = new URL(baseUrl);
    return `${url.protocol}//${url.hostname}/*`;
}

// Tests address and token step by step, so the message says which part is wrong.
// Returns [messageKey, substitutions]; keys starting with "connectionOk" mean success. fetchFn is injectable for tests.
export async function checkConnection(baseUrl, token, fetchFn = fetch) {
    let res;
    try {
        res = await fetchFn(apiUrl(baseUrl, "app/about"));
    } catch (e) {
        return ["connectionUnreachable", [e.message]];
    }
    // A wrong path often still answers 200 with Mealie's web page (HTML) instead of JSON.
    const about = res.ok ? await res.json().catch(() => null) : null;
    if (!about?.version) return ["connectionNotMealie", [String(res.status)]];
    const self = await fetchFn(apiUrl(baseUrl, "users/self"), { headers: { Authorization: `Bearer ${token}` } });
    if (self.status === 401 || self.status === 403) return ["connectionTokenInvalid", [about.version]];
    if (!self.ok) return ["connectionNotMealie", [String(self.status)]];
    const user = await self.json();
    return ["connectionOk", [about.version, user.username || user.email || "?"]];
}
