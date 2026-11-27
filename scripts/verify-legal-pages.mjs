import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const output = new URL("../_site/", import.meta.url);
const publishedBase = "https://metergames.github.io/metergames/";
const home = readFileSync(new URL("index.html", output), "utf8");
const policies = [
    { route: "privacy", title: "Privacy Policy" },
    { route: "terms", title: "Terms of Use" },
];

for (const { route, title } of policies) {
    // GitHub Pages serves the same root HTML file with or without the .html extension.
    const page = readFileSync(new URL(`${route}.html`, output), "utf8");
    assert.ok(page.includes(`<link rel="canonical" href="${publishedBase}${route}">`), `Changed canonical URL for ${title}`);
    assert.ok(page.includes(`<h1>${title}</h1>`), `Missing policy content for ${title}`);
    assert.ok(home.includes(`href="${route}">${title}</a>`), `Missing legacy link for ${title}`);
}

console.log("Privacy Policy and Terms of Use are available at their existing paths.");
