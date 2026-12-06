// Screenshots of the real popup and settings page with demo data, in English and German.
// Output: docs/screenshots/{en,de}/{popup,imported,duplicate,settings,overview}.png. Usage: node tools/make-screenshots.mjs
// The extension pages are served over a local HTTP server and the chrome.* API is replaced by a mock,
// so no Mealie server and no installed extension are needed.
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { launch, ROOT } from "./chrome.mjs";
const VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, "manifest.json"), "utf8")).version;

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml" };
const server = http.createServer((req, res) => {
    const file = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        res.writeHead(404).end();
        return;
    }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" }).end(fs.readFileSync(file));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`;

// Demo data only, never real data. The image is a drawn placeholder, not a photo from a shop.
const dish = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 160"><rect width="320" height="160" fill="#3b2a1e"/>
<ellipse cx="160" cy="92" rx="110" ry="52" fill="#f4efe8"/><ellipse cx="160" cy="84" rx="92" ry="38" fill="#e58325"/>
<circle cx="125" cy="78" r="10" fill="#f6c453"/><circle cx="170" cy="92" r="9" fill="#f6c453"/><circle cx="195" cy="72" r="8" fill="#f6c453"/>
<circle cx="145" cy="98" r="6" fill="#4f8a3c"/><circle cx="205" cy="94" r="6" fill="#4f8a3c"/><circle cx="118" cy="95" r="5" fill="#4f8a3c"/></svg>`;
const image = `data:image/svg+xml;base64,${Buffer.from(dish).toString("base64")}`;
const DEMO = {
    en: {
        recipe: { name: "Potato and Carrot Curry", recipeYield: "4", totalTime: "PT50M", image,
            recipeIngredient: ["600.0 g waxy potatoes", "5.0 carrots", "2.0 onions", "400.0 ml vegetable stock", "250.0 g baby spinach", "2.0 tsp curry powder", "salt", "pepper"],
            recipeInstructions: Array.from({ length: 5 }, (_, i) => ({ "@type": "HowToStep", text: `Step ${i + 1}` })) },
        categories: ["Main course", "Quick", "Vegetarian"],
        tags: ["Curry", "One pot", "Winter"],
        checked: ["Main course", "Vegetarian", "Curry"],
    },
    de: {
        recipe: { name: "Kartoffel-Möhren-Curry", recipeYield: "4", totalTime: "PT50M", image,
            recipeIngredient: ["600.0 g festkochende Kartoffeln", "5.0 Möhren", "2.0 Zwiebeln", "400.0 ml Gemüsebrühe", "250.0 g ja! Babyspinat", "2.0 TL Currypulver", "Salz", "Pfeffer"],
            recipeInstructions: Array.from({ length: 5 }, (_, i) => ({ "@type": "HowToStep", text: `Schritt ${i + 1}` })) },
        categories: ["Hauptgericht", "Schnell", "Vegetarisch"],
        tags: ["Curry", "Eintopf", "Winter"],
        checked: ["Hauptgericht", "Vegetarisch", "Curry"],
    },
};

// Runs in the page before any script: fake chrome.* API and fake Mealie responses.
const mock = (lang, messages, demo) => `(() => {
    const messages = ${JSON.stringify(messages)};
    const demo = ${JSON.stringify(demo)};
    const store = { mealieUrl: "http://mealie.local:9000", mealieToken: "demo-token",
        rememberSelection: true, savedOrganizerIds: demo.checked };
    const ld = JSON.stringify({ "@context": "https://schema.org", "@type": "Recipe", ...demo.recipe });
    window.chrome = {
        i18n: {
            getUILanguage: () => "${lang}",
            getMessage: (key, subs = []) => (messages[key]?.message ?? "").replace(/\\$(\\$|\\d)/g, (_, x) => x === "$" ? "$" : subs[x - 1]),
        },
        storage: { local: {
            get: async keys => Object.fromEntries([].concat(keys).filter(k => k in store).map(k => [k, store[k]])),
            set: async values => Object.assign(store, values),
        } },
        permissions: { contains: async () => true, request: async () => true },
        tabs: { query: async () => [{ id: 1, url: "https://recipes.example/curry" }], create: () => {} },
        scripting: { executeScript: async () => [{ result: { ld: [ld], html: "", title: "" } }] },
        runtime: { openOptionsPage: () => {}, getManifest: () => ({ version: ${JSON.stringify(VERSION)} }) },
    };
    const json = body => new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" } });
    const organizer = name => ({ id: name, name, slug: name.toLowerCase() });
    window.fetch = async (url, options = {}) => {
        url = String(url);
        if (url.includes("/organizers/categories")) return json({ items: demo.categories.map(organizer) });
        if (url.includes("/organizers/tags")) return json({ items: demo.tags.map(organizer) });
        if (url.includes("/users/self")) return json({ groupSlug: "home", username: "demo" });
        if (url.includes("/app/about")) return json({ version: "v3.31.0" });
        if (options.method === "POST") return json("curry");
        if (options.method === "PATCH") return json({});
        // Duplicate search: nothing found, unless the page was opened as popup.html?duplicate.
        return json({ items: location.search === "?duplicate" ? [{ slug: "curry" }] : [] });
    };
})();`;

const chrome = await launch();
try {
    for (const lang of ["en", "de"]) {
        const messages = JSON.parse(fs.readFileSync(path.join(ROOT, `_locales/${lang}/messages.json`), "utf8"));
        const { identifier } = await chrome.cdp("Page.addScriptToEvaluateOnNewDocument", { source: mock(lang, messages, DEMO[lang]) });
        const out = name => path.join(ROOT, `docs/screenshots/${lang}/${name}.png`);
        const shoot = async (name, width) => {
            await chrome.cdp("Emulation.setDeviceMetricsOverride", { width, height: 400, deviceScaleFactor: 2, mobile: false });
            await chrome.sleep(300);
            const height = await chrome.eval("Math.ceil(document.documentElement.scrollHeight)");
            await chrome.screenshot(out(name), width, height, 2);
        };

        await chrome.cdp("Page.navigate", { url: `${base}/src/popup.html` });
        await chrome.sleep(1200);
        await chrome.eval(`document.getElementById("preview-ingredients").open = true`);
        await shoot("popup", 344);

        await chrome.eval(`document.getElementById("import").click()`);
        await chrome.sleep(800);
        await shoot("imported", 344);

        await chrome.cdp("Page.navigate", { url: `${base}/src/popup.html?duplicate` });
        await chrome.sleep(1200);
        await shoot("duplicate", 344);

        await chrome.cdp("Page.navigate", { url: `${base}/src/options.html` });
        await chrome.sleep(1000);
        await chrome.eval(`document.getElementById("check").click()`);
        await chrome.sleep(500);
        assert.match(await chrome.eval(`document.getElementById("check-result").textContent`), /^✅/, "connection check");
        await shoot("settings", 460);

        await chrome.cdp("Page.removeScriptToEvaluateOnNewDocument", { identifier });

        // Overview: a demo recipe page with the popup opened over it, as in real use.
        const popup = `data:image/png;base64,${fs.readFileSync(out("popup")).toString("base64")}`;
        const r = DEMO[lang].recipe;
        const lines = n => Array.from({ length: n }, (_, i) => `<i style="width:${92 - (i % 3) * 14}%"></i>`).join("");
        const html = `<html><body><style>
            body{margin:0;width:960px;height:720px;overflow:hidden;font-family:"Noto Sans","DejaVu Sans",sans-serif;background:#f6f3ee;color:#2b2b2b}
            .bar{height:44px;background:#dfe1e5;display:flex;align-items:center;gap:10px;padding:0 14px}
            .url{flex:1;height:28px;border-radius:14px;background:#fff;color:#555;font-size:14px;line-height:28px;padding:0 14px}
            .ext{width:26px;height:26px;border-radius:6px;outline:2px solid #e58325;outline-offset:2px}
            .page{padding:28px 40px;width:520px}
            h1{font-size:34px;margin:0 0 14px}
            .hero{width:520px;height:250px;border-radius:10px;background:url('${r.image}') center/cover}
            i{display:block;height:12px;border-radius:6px;background:#d9d3ca;margin:12px 0}
            .popup{position:absolute;right:18px;top:52px;width:344px;border-radius:10px;box-shadow:0 12px 40px rgba(0,0,0,.35)}
            </style>
            <div class="bar"><div class="url">recipes.example/curry</div><img class="ext" src="data:image/png;base64,${fs.readFileSync(path.join(ROOT, "icons/icon48.png")).toString("base64")}"></div>
            <div class="page"><h1>${r.name}</h1><div class="hero"></div>${lines(8)}</div>
            <img class="popup" src="${popup}"></body></html>`;
        const { frameTree } = await chrome.cdp("Page.getFrameTree");
        await chrome.cdp("Page.setDocumentContent", { frameId: frameTree.frame.id, html });
        await chrome.screenshot(out("overview"), 960, 720, 1);
    }
} finally {
    chrome.close();
    server.close();
}
process.exit();
