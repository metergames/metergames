const { createHash } = require("node:crypto");
const { readFileSync } = require("node:fs");

module.exports = function (eleventyConfig) {
    for (const asset of ["images", "style.css", "script.js", "cipher.css", "cipher.js", "tightbay.css", "tightbay.js", "fonts", "contributions.js", "ryan-morov-resume.pdf"]) {
        eleventyConfig.addPassthroughCopy(asset);
    }

    for (const watched of ["./script.js", "./cipher.css", "./cipher.js", "./tightbay.css", "./tightbay.js"]) eleventyConfig.addWatchTarget(watched);
    eleventyConfig.addFilter("assetVersion", (path) =>
        createHash("sha256").update(readFileSync(path)).digest("hex").slice(0, 12));

    eleventyConfig.addFilter("localeRoute", (url, prefix = "") => {
        const route = url.replace(/^\/(?:fr\/)?/, "").replace(/(?:^|\/)index\.html$|\.html$/g, "");
        return `/${prefix}${route}`;
    });
    eleventyConfig.addFilter("localDate", (date, language) => {
        return new Intl.DateTimeFormat(language, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(date));
    });

    for (const name of ["inter", "space-grotesk"]) {
        const packagePath = `node_modules/@fontsource-variable/${name}`;
        eleventyConfig.addPassthroughCopy({
            [`${packagePath}/files/${name}-latin-wght-normal.woff2`]: `fonts/${name}.woff2`,
            [`${packagePath}/LICENSE`]: `fonts/${name}-LICENSE.txt`,
        });
    }

    return {
        dir: { input: "site", output: "_site" },
        templateFormats: ["njk"],
    };
};
