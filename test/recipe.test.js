import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { findRecipe, cleanRecipe, formatTime, mealieEndpoint, recipeEndpoint, originPattern, duplicateSearchEndpoint, recipePageUrl, apiUrl, recipePatch, parseRules, previewInfo, useMessages, checkConnection } from "../src/recipe.js";

const fixture = name => readFileSync(new URL(`fixtures/${name}`, import.meta.url), "utf8");
const messages = lang => JSON.parse(readFileSync(new URL(`../_locales/${lang}/messages.json`, import.meta.url), "utf8"));

// Same substitution rules as chrome.i18n.getMessage: $1..$9 and $$ for a literal dollar.
const de = messages("de");
useMessages((key, subs = []) => de[key].message.replace(/\$(\$|\d)/g, (_, x) => (x === "$" ? "$" : subs[x - 1])));

test("finds recipe nested in mainEntity", () => {
    const r = findRecipe(["{\"@type\":\"BreadcrumbList\"}", fixture("nested.json")]);
    assert.equal(r.name, "Kartoffel-Möhren-Curry");
    assert.equal(r["@type"], "Recipe");
});

test("finds recipe despite raw line breaks inside strings", () => {
    const r = findRecipe([fixture("linebreaks.jsonld")]);
    assert.ok(r, "recipe found");
    assert.ok(r.recipeIngredient.includes("Milch 150 ml"));
});

test("finds recipe in @graph with array @type", () => {
    const r = findRecipe([JSON.stringify({ "@graph": [{ "@type": "WebPage" }, { "@type": ["Recipe", "Thing"], name: "X" }] })]);
    assert.equal(r.name, "X");
});

test("returns null without recipe or with broken JSON", () => {
    assert.equal(findRecipe(["{\"@type\":\"Organization\"}", "{not json"]), null);
    assert.equal(findRecipe([]), null);
});

test("formatTime", () => {
    assert.equal(formatTime("PT50M"), "50 Minuten");
    assert.equal(formatTime("PT1H30M"), "1 Stunde 30 Minuten");
    assert.equal(formatTime("PT2H"), "2 Stunden");
    assert.equal(formatTime("PT0M"), null);
    assert.equal(formatTime("P1DT2H"), "26 Stunden");
    assert.equal(formatTime("P0DT0H45M"), "45 Minuten");
    assert.equal(formatTime(undefined), null);
    assert.equal(formatTime("ca. 20 Min"), "ca. 20 Min");
});

test("cleanRecipe on shop data", () => {
    const original = findRecipe([fixture("nested.json")]);
    const r = cleanRecipe(original, "https://shop.example/rezepte/kartoffel-moehren-curry/");
    assert.equal(r.recipeIngredient[0], "600 g festkochende Kartoffeln");
    assert.equal(r.recipeIngredient[1], "5 Möhren");
    assert.ok(r.recipeInstructions.every(s => !("name" in s)));
    assert.ok(r.recipeInstructions.every(s => !s.text.startsWith("Originales Rezept")));
    assert.equal(r.recipeInstructions.length, original.recipeInstructions.length + 1);
    assert.equal(r.recipeInstructions.at(-1).text, "Zubereitungszeit: 25 Minuten - Kochzeit: 25 Minuten - Gesamtzeit: 50 Minuten");
    assert.match(r["@context"], /schema\.org/);
    assert.equal(cleanRecipe({})["@context"], "https://schema.org");
    assert.ok(original.recipeInstructions[0].name, "input not mutated");
});

test("cleanRecipe drops .0 and keeps real decimals", () => {
    const r = cleanRecipe({ recipeIngredient: ["1.0 Pck. Butter", "0.5 l Milch", "2.5 kg Mehl", "Salz"] });
    assert.deepEqual(r.recipeIngredient, ["1 Pck. Butter", "0.5 l Milch", "2.5 kg Mehl", "Salz"]);
});

test("parseRules: comments, delete rules, replacements, errors", () => {
    const rules = parseRules("# comment\n\nBio\\s+\nEL => Esslöffel\n");
    assert.equal(rules.length, 2);
    const r = cleanRecipe({ recipeIngredient: ["2 EL Bio  Öl"] }, undefined, rules);
    assert.deepEqual(r.recipeIngredient, ["2 Esslöffel Öl"]);
    assert.throws(() => parseRules("ok\n(kaputt"), /Zeile 2/);
    assert.deepEqual(cleanRecipe({ recipeIngredient: ["1.0 Ei"] }, undefined, []).recipeIngredient, ["1.0 Ei"]);
});

test("cleanRecipe handles string and missing instructions", () => {
    assert.equal(cleanRecipe({ recipeInstructions: "Alles mischen." }).recipeInstructions[0].text, "Alles mischen.");
    assert.deepEqual(cleanRecipe({}).recipeInstructions, []);
    const step = { "@type": "HowToStep", text: "Mischen." };
    assert.deepEqual(cleanRecipe({ recipeInstructions: step }).recipeInstructions, [step]);
    assert.deepEqual(cleanRecipe({ recipeInstructions: { "@type": "ItemList", itemListElement: [step, step] } }).recipeInstructions, [step, step]);
});

test("mealieEndpoint and originPattern", () => {
    assert.equal(mealieEndpoint("http://localhost:6100/"), "http://localhost:6100/api/recipes/create/html-or-json");
    assert.equal(mealieEndpoint("https://example.org/mealie"), "https://example.org/mealie/api/recipes/create/html-or-json");
    assert.equal(recipeEndpoint("http://localhost:6100/", "kartoffel-curry"), "http://localhost:6100/api/recipes/kartoffel-curry");
    assert.throws(() => mealieEndpoint("ftp://x"));
    assert.equal(recipePageUrl("http://m:9000/", "a b", "home"), "http://m:9000/g/home/r/a%20b");
    assert.equal(recipePageUrl("https://x.org/mealie", "curry"), "https://x.org/mealie/recipe/curry");
});

test("apiUrl and recipePatch", () => {
    assert.equal(apiUrl("https://x.org/mealie/", "organizers/tags"), "https://x.org/mealie/api/organizers/tags");
    assert.deepEqual(recipePatch("u", [], []), { orgURL: "u" });
    const cat = { id: "1", name: "Dessert", slug: "dessert" };
    assert.deepEqual(recipePatch("u", [cat], []), { orgURL: "u", recipeCategory: [cat] });
    assert.deepEqual(recipePatch("u", [], [cat]), { orgURL: "u", tags: [cat] });
});

test("duplicateSearchEndpoint drops fragment and escapes quotes", () => {
    const url = new URL(duplicateSearchEndpoint("http://m:9000", 'https://shop.de/r?a="1"#step_2'));
    assert.equal(url.pathname, "/api/recipes");
    assert.equal(url.searchParams.get("perPage"), "1");
    assert.equal(url.searchParams.get("queryFilter"), 'org_url = "https://shop.de/r?a=\\"1\\""');
    assert.throws(() => mealieEndpoint("kein url"));
    assert.equal(originPattern("http://localhost:6100"), "http://localhost/*");
});

test("previewInfo handles schema.org variants", () => {
    const shop = previewInfo(findRecipe([fixture("nested.json")]));
    assert.equal(shop.image, "https://shop.example/images/curry-wide.jpg");
    assert.equal(shop.servings, "4");
    assert.equal(shop.totalTime, "50 Minuten");
    assert.equal(shop.ingredients.length, 12);
    assert.ok(shop.steps > 0);
    const odd = previewInfo({ image: { url: "x.jpg" }, recipeYield: ["2", "2 Portionen"], recipeInstructions: "Mischen." });
    assert.deepEqual(odd, { image: "x.jpg", servings: "2", totalTime: null, ingredients: [], steps: 1 });
    assert.deepEqual(previewInfo({}), { image: null, servings: null, totalTime: null, ingredients: [], steps: 0 });
});

test("locales: en and de have the same keys, and every key used in the code exists", () => {
    const en = messages("en");
    assert.deepEqual(Object.keys(en).sort(), Object.keys(de).sort());
    const code = ["src/popup.js", "src/options.js", "src/recipe.js", "src/popup.html", "src/options.html", "manifest.json"]
        .map(f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8")).join("\n");
    const used = [...code.matchAll(/(?:\bmsg|\bt)\("(\w+)"|data-i18n(?:-placeholder)?="(\w+)"|__MSG_(\w+)__/g)].map(m => m[1] || m[2] || m[3]);
    assert.ok(used.length > 30, "found the keys");
    for (const key of used) assert.ok(en[key], `missing key ${key}`);
});

test("version in manifest.json and package.json match", () => {
    const read = f => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), "utf8")).version;
    assert.equal(read("manifest.json"), read("package.json"));
});

test("checkConnection names the part that fails", async () => {
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status });
    const mealie = token => async (url, options = {}) => {
        if (url === "http://m:9000/api/app/about") return json({ version: "v3.31.0" });
        if (url.startsWith("http://m:9000/g/")) return new Response("<!DOCTYPE html>", { status: 200 }); // the web app
        if (url === "http://m:9000/api/users/self") return options.headers.Authorization === `Bearer ${token}` ? json({ username: "jam" }) : json({}, 401);
        return json({}, 404);
    };
    assert.deepEqual(await checkConnection("http://m:9000", "good", mealie("good")), ["connectionOk", ["v3.31.0", "jam"]]);
    assert.deepEqual(await checkConnection("http://m:9000", "bad", mealie("good")), ["connectionTokenInvalid", ["v3.31.0"]]);
    assert.deepEqual(await checkConnection("http://m:9000/g/home", "good", mealie("good")), ["connectionNotMealie", ["200"]]);
    const offline = async () => { throw new TypeError("Failed to fetch"); };
    assert.deepEqual(await checkConnection("http://m:9000", "good", offline), ["connectionUnreachable", ["Failed to fetch"]]);
});
